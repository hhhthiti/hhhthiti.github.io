export function exibirPrevia(elemento, foto) {
  if (elemento.src.startsWith("blob:")) URL.revokeObjectURL(elemento.src);
  elemento.removeAttribute("src");
  elemento.hidden = !foto;
  if (foto) elemento.src = URL.createObjectURL(foto);
}

export async function prepararFoto(foto, limite) {
  const url = URL.createObjectURL(foto);
  try {
    const imagem = new Image();
    imagem.src = url;
    await imagem.decode();
    const escala = Math.min(1, limite / Math.max(imagem.naturalWidth, imagem.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(imagem.naturalWidth * escala));
    canvas.height = Math.max(1, Math.round(imagem.naturalHeight * escala));
    const pincel = canvas.getContext("2d");
    pincel.fillStyle = "#fff";
    pincel.fillRect(0, 0, canvas.width, canvas.height);
    pincel.drawImage(imagem, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Imagem inválida")), "image/jpeg", .86);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function lerComoDataUrl(foto) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(foto);
  });
}
