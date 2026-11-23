// Fotos inseridas no painel são Data URLs locais. Os demais arquivos vêm de public/assets.
export const asset = (file) => /^data:image\/(jpeg|png|webp);base64,/.test(file) ?
  file : `${import.meta.env.BASE_URL}assets/${file}`;
