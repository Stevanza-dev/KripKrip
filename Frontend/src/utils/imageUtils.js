// ============================================================================
// IMAGE UTILITIES
// ============================================================================

export const imageToBase64Payload = (imageFile) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const raw = imageData.data;

        const rgb = new Uint8Array((raw.length / 4) * 3);
        for (let i = 0, j = 0; i < raw.length; i += 4, j += 3) {
          rgb[j] = raw[i];
          rgb[j + 1] = raw[i + 1];
          rgb[j + 2] = raw[i + 2];
        }

        let binary = '';
        for (let i = 0; i < rgb.length; i++) {
          binary += String.fromCharCode(rgb[i]);
        }
        const data_b64 = btoa(binary);

        resolve({
          width: canvas.width,
          height: canvas.height,
          mode: 'RGB',
          data_b64
        });
      };
      img.src = e.target.result;
    };

    reader.onerror = reject;
    reader.readAsDataURL(imageFile);
  });
};

export const base64ToImageUrl = (imageMeta) => {
  const { width, height, mode, data_b64 } = imageMeta;
  const binary = atob(data_b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(width, height);

  for (let i = 0, j = 0; i < bytes.length; i += 3, j += 4) {
    imageData.data[j] = bytes[i];
    imageData.data[j + 1] = bytes[i + 1];
    imageData.data[j + 2] = bytes[i + 2];
    imageData.data[j + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL();
};