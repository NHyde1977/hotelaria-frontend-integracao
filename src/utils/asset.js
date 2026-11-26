// Suporta imagens locais, Data URLs e fotos do API Gateway.
export const asset = (file) => {
  if (!file) return '';

  if (
    /^data:image\/(jpeg|png|webp);base64,/.test(file) ||
    file.startsWith('/api-hotel/')
  ) {
    return file;
  }

  return `${import.meta.env.BASE_URL}assets/${file}`;
};