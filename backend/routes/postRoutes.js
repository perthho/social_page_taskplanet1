const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');

const router = express.Router();

const MAX_IMAGE_DATA_LENGTH = 5 * 1024 * 1024; // ~3.7 MB binary after base64

const isValidImageUrl = (value) => {
  if (!value) return true;
  if (value.startsWith('data:image/')) {
    return (
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value) &&
      value.length <= MAX_IMAGE_DATA_LENGTH
    );
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const formatPost = (post) => ({
  id: post._id.toString(),
  author: post.author.toString(),
  username: post.username,
  avatarColor: post.avatarColor || '#2563eb',
  text: post.text || '',
  imageUrl: post.imageUrl || '',
  likes: (post.likes || []).map((like) => ({
    userId: like.userId.toString(),
    username: like.username,
  })),
  likesCount: (post.likes || []).length,
  comments: (post.comments || []).map((comment) => ({
    id: comment._id.toString(),
    userId: comment.userId.toString(),
    username: comment.username,
    avatarColor: comment.avatarColor || '#2563eb',
    text: comment.text,
    createdAt: comment.createdAt,
  })),
  commentsCount: (post.comments || []).length,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
});

// GET /api/posts?page=1&limit=10  (Public feed with pagination)
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 30);
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      Post.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Post.countDocuments(),
    ]);

    const totalPages = Math.max(Math.ceil(total / limit), 1);

    res.json({
      posts: posts.map(formatPost),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/posts  (Create post: text, image, or both)
router.post('/', protect, async (req, res, next) => {
  try {
    const text = (req.body.text || '').trim();
    const imageUrl = (req.body.imageUrl || '').trim();

    if (!text && !imageUrl) {
      return res.status(400).json({
        message: 'Please add some text or an image to create a post.',
      });
    }

    if (text.length > 2000) {
      return res.status(400).json({
        message: 'Post text cannot exceed 2000 characters.',
      });
    }

    if (imageUrl && !isValidImageUrl(imageUrl)) {
      return res.status(400).json({
        message: 'Please provide a valid image URL (http/https) or upload an image under 3 MB.',
      });
    }

    const post = await Post.create({
      author: req.user._id,
      username: req.user.username,
      avatarColor: req.user.avatarColor,
      text,
      imageUrl,
    });

    res.status(201).json({ post: formatPost(post) });
  } catch (err) {
    next(err);
  }
});

// POST /api/posts/:id/like  (Toggle like & store username)
router.post('/:id/like', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const userIdStr = req.user._id.toString();
    const existingIndex = post.likes.findIndex(
      (like) => like.userId.toString() === userIdStr
    );

    if (existingIndex > -1) {
      post.likes.splice(existingIndex, 1);
    } else {
      post.likes.push({
        userId: req.user._id,
        username: req.user.username,
      });
    }

    await post.save();
    res.json({
      post: formatPost(post),
      liked: existingIndex === -1,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/posts/:id/comments  (Add comment & store username)
router.post('/:id/comments', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    const text = (req.body.text || '').trim();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }
    if (!text) {
      return res.status(400).json({ message: 'Comment cannot be empty.' });
    }
    if (text.length > 500) {
      return res.status(400).json({ message: 'Comment cannot exceed 500 characters.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    post.comments.push({
      userId: req.user._id,
      username: req.user.username,
      avatarColor: req.user.avatarColor,
      text,
    });

    await post.save();
    res.status(201).json({ post: formatPost(post) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/posts/:id  (Author only)
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own posts.' });
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted.', id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
