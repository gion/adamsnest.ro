const warps: Record<string, readonly [horizontal: number, vertical: number]> = {
  XS: [-0.52, -0.58],
  S: [-0.27, -0.22],
  L: [0.23, -0.04],
  XL: [0.43, -0.16],
  XXL: [0.59, -0.28],
};

function sourcePosition(position: number, extent: number, strength: number) {
  const turn = 2 * Math.PI;
  // Stretch the center of the shot while keeping both edges in place.
  return position + strength * extent * Math.sin(turn * position / extent) / turn;
}

export function setupShirtPreview(card: HTMLElement) {
  const image = card.querySelector<HTMLImageElement>('[data-shirt-photo]');
  const preview = card.querySelector<HTMLCanvasElement>('[data-shirt-preview]');
  const sizes = card.querySelector('[data-sizes]');
  if (!image || !preview || !sizes) return;

  const buffer = document.createElement('canvas');
  const horizontal = buffer.getContext('2d', { alpha: false });
  const vertical = preview.getContext('2d', { alpha: false });
  if (!horizontal || !vertical) return;

  const drawPreview = () => {
    const size = sizes.querySelector<HTMLInputElement>('input:checked')?.value ?? 'M';
    const warp = warps[size];
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!warp || !width || !height) {
      preview.hidden = true;
      return;
    }

    if (preview.width !== width || preview.height !== height) {
      preview.width = buffer.width = width;
      preview.height = buffer.height = height;
    }

    const step = 3;
    for (let x = 0; x < width; x += step) {
      const end = Math.min(x + step, width);
      const startX = sourcePosition(x, width, warp[0]);
      const endX = sourcePosition(end, width, warp[0]);
      horizontal.drawImage(image, startX, 0, endX - startX, height, x, 0, end - x, height);
    }
    for (let y = 0; y < height; y += step) {
      const end = Math.min(y + step, height);
      const startY = sourcePosition(y, height, warp[1]);
      const endY = sourcePosition(end, height, warp[1]);
      vertical.drawImage(buffer, 0, startY, width, endY - startY, 0, y, width, end - y);
    }
    preview.hidden = false;
  };

  sizes.addEventListener('change', drawPreview);
  image.addEventListener('load', drawPreview);
  drawPreview();
}
