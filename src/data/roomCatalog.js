// IDs 1 e 2 são preservados para manter as reservas locais já gravadas.
export const catalog = [
  { id: 1, slug: 'standard', name: 'Standard', category: 'Standard', capacity: 2, rate: 45000,
    photo: 'catalog-imgRectangle10.png', beds: '1 cama de casal', description: 'Uma acomodação confortável para até duas pessoas.' },
  { id: 3, slug: 'superior', name: 'Superior', category: 'Superior', capacity: 2, rate: 70000, accessible: true,
    photo: 'catalog-imgRectangle11.png', gallery: ['superior-imgFotosTipoDeQuarto.png', 'superior-imgRectangle28.png', 'superior-imgRectangle29.png'],
    beds: '1 cama queen size', description: 'Uma acomodação com acessibilidade para até duas pessoas.' },
  { id: 2, slug: 'deluxe', name: 'Deluxe', category: 'Luxo', capacity: 4, rate: 80000,
    photo: 'catalog-imgRectangle22.png', gallery: ['deluxe-imgRectangle29.png', 'deluxe-imgRectangle28.png', 'deluxe-imgRectangle30.png'],
    beds: '2 camas queen size', description: 'Uma acomodação ampla para até quatro pessoas.' },
];

export const amenities = [
  ['Ar-condicionado', 'superior-imgEnergyIconsAirConditioning48Bold.svg'],
  ['Wi-Fi gratuito', 'superior-imgBoxiconsWifiFilled.svg'],
  ['TV a cabo', 'superior-imgBxTv.svg'],
  ['Frigobar', 'superior-imgFridge.png'],
  ['Telefone', 'superior-imgPhone.png'],
  ['Secador de cabelo', 'superior-imgVector.svg'],
  ['Ferro de passar', 'superior-imgIroning.png'],
];

export const money = (cents) => new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL',
}).format(cents / 100);

export const roomPath = (room) => room.slug ?? room.id;
