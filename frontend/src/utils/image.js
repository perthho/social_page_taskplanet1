/**
 * Compresses an uploaded image file in the browser and converts it to a
 * base64 data URL so it can be stored cleanly in MongoDB without external storage.
 */
export function compressImageToDataUrl(file, maxDimension = 1080, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Please select a PNG, JPG, WebP, or GIF image.'));
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Please choose an image smaller than 8 MB.'));
      return;
    }

    // Preserve animated GIFs as-is if small enough
    if (file.type === 'image/gif') {
      if (file.size > 2.5 * 1024 * 1024) {
        reject(new Error('GIF files must be smaller than 2.5 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the selected image.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}
