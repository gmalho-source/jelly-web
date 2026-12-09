"use client";

import { useEffect, useRef } from "react";

/**
 * O fundo do topo do teste pós-quântico: uma grelha de pontos que deixa de
 * estar assente onde o rato passa.
 *
 * Em repouso é uma grelha quase invisível, parada — o que está no ecrã quando
 * a página abre não se anima, e este topo está sempre. Perto do rato cada
 * ponto desdobra-se em dois e a luz passa de um para o outro: está nos dois
 * sítios até alguém o deixar em paz. Quando o rato se afasta, volta a assentar.
 * É a ideia da página — o que hoje está fechado pode deixar de estar — e não
 * partículas a flutuar, que é o fundo de metade dos sites de tecnologia.
 *
 * Só se mexe com rato a sério. Num ecrã tátil não há onde apontar, e a quem
 * pediu menos movimento não se dá nenhum: aos dois fica a grelha parada, que é
 * o mesmo desenho. O ciclo de desenho pára sozinho quando tudo assentou, para
 * não gastar bateria a pintar uma imagem que não muda.
 *
 * Ouve o rato no elemento que o contém, não em si: fica por trás do texto e
 * com `pointer-events: none`, para nunca roubar um clique à caixa.
 */
export type Intensidade = "suave" | "medio" | "forte";

const PASSO = 30;
const PAPEL = "244,246,248";
const LAVANDA = "195,171,255";
const REPOUSO = 0.13;

/** Raio de alcance do rato, afastamento máximo dos dois estados, brilho. */
const MEDIDAS: Record<Intensidade, { raio: number; afasta: number; brilho: number; fio: number }> = {
  suave: { raio: 170, afasta: 7, brilho: 0.55, fio: 0 },
  medio: { raio: 230, afasta: 10, brilho: 0.85, fio: 0.2 },
  forte: { raio: 310, afasta: 13, brilho: 1, fio: 0.34 },
};

/** Um número entre 0 e 1 que é sempre o mesmo para o mesmo ponto. */
const acaso = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function CampoQuantico({
  intensidade = "medio",
  className = "",
}: {
  intensidade?: Intensidade;
  className?: string;
}) {
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = tela.current;
    const palco = canvas?.parentElement;
    const x = canvas?.getContext("2d");
    if (!canvas || !palco || !x) return;

    // PROVISÓRIO, só para escolher no preview: `?campo=suave|medio|forte` troca
    // a intensidade sem novo deploy. Sai daqui quando a escolha estiver feita.
    const pedida = new URLSearchParams(window.location.search).get("campo");
    const { raio, afasta, brilho, fio } = MEDIDAS[pedida && pedida in MEDIDAS ? (pedida as Intensidade) : intensidade];
    const vivo =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let largura = 0;
    let altura = 0;
    let colunas = 0;
    let linhas = 0;
    // Quanto cada ponto está fora do repouso, de 0 a 1.
    let fora = new Float32Array(0);
    let rato: { x: number; y: number } | null = null;
    let quadro = 0;
    let antes = 0;

    const desenha = (agora: number) => {
      const dt = Math.min(0.05, antes ? (agora - antes) / 1000 : 0.016);
      antes = agora;
      const t = agora / 1000;
      // Sobe depressa e assenta devagar: o rasto fica um instante atrás do rato.
      const sobe = 1 - Math.exp(-dt * 9);
      const desce = 1 - Math.exp(-dt * 1.6);

      x.clearRect(0, 0, largura, altura);
      x.fillStyle = `rgba(${PAPEL},${REPOUSO})`;
      let acordados = 0;

      for (let l = 0; l < linhas; l++) {
        for (let c = 0; c < colunas; c++) {
          const i = l * colunas + c;
          const px = c * PASSO + PASSO / 2;
          const py = l * PASSO + PASSO / 2;

          let alvo = 0;
          if (rato) {
            const d = Math.hypot(px - rato.x, py - rato.y);
            if (d < raio) alvo = (1 - d / raio) ** 2;
          }
          const e = fora[i] + (alvo - fora[i]) * (alvo > fora[i] ? sobe : desce);
          fora[i] = e < 0.004 && alvo === 0 ? 0 : e;

          if (fora[i] === 0) {
            x.fillRect(px - 0.75, py - 0.75, 1.5, 1.5);
            continue;
          }
          acordados++;

          // Dois estados, e a luz a passar de um para o outro. Cada ponto tem
          // o seu ângulo e o seu compasso, senão a grelha pulsava em coro.
          const angulo = acaso(i) * Math.PI;
          const vai = Math.sin(t * (3.2 + acaso(i + 0.5) * 2.4) + acaso(i + 0.25) * 6.283);
          const dx = Math.cos(angulo) * afasta * e;
          const dy = Math.sin(angulo) * afasta * e;
          const r = 0.75 + e * 1.5;

          if (fio) {
            x.strokeStyle = `rgba(${LAVANDA},${fio * e})`;
            x.lineWidth = 1;
            x.beginPath();
            x.moveTo(px - dx, py - dy);
            x.lineTo(px + dx, py + dy);
            x.stroke();
          }
          for (const lado of [-1, 1]) {
            const luz = REPOUSO + (0.5 + 0.5 * vai * lado) * e * brilho;
            x.fillStyle = `rgba(${LAVANDA},${luz})`;
            x.beginPath();
            x.arc(px + dx * lado, py + dy * lado, r, 0, 6.283);
            x.fill();
          }
          x.fillStyle = `rgba(${PAPEL},${REPOUSO})`;
        }
      }

      quadro = rato || acordados ? requestAnimationFrame(desenha) : 0;
      if (!quadro) antes = 0;
    };

    const acorda = () => {
      if (!quadro) quadro = requestAnimationFrame(desenha);
    };

    const mede = () => {
      const caixa = palco.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      largura = Math.round(caixa.width);
      altura = Math.round(caixa.height);
      canvas.width = Math.round(largura * dpr);
      canvas.height = Math.round(altura * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      colunas = Math.ceil(largura / PASSO);
      linhas = Math.ceil(altura / PASSO);
      fora = new Float32Array(colunas * linhas);
      // Um quadro só: é o repouso, e é tudo o que vê quem não tem movimento.
      cancelAnimationFrame(quadro);
      quadro = 0;
      antes = 0;
      desenha(performance.now());
    };

    const move = (evento: PointerEvent) => {
      if (evento.pointerType !== "mouse") return;
      const caixa = palco.getBoundingClientRect();
      rato = { x: evento.clientX - caixa.left, y: evento.clientY - caixa.top };
      acorda();
    };
    const sai = () => {
      rato = null;
    };

    const observador = new ResizeObserver(mede);
    observador.observe(palco);
    if (vivo) {
      palco.addEventListener("pointermove", move);
      palco.addEventListener("pointerleave", sai);
    }

    return () => {
      observador.disconnect();
      palco.removeEventListener("pointermove", move);
      palco.removeEventListener("pointerleave", sai);
      cancelAnimationFrame(quadro);
    };
  }, [intensidade]);

  return <canvas ref={tela} aria-hidden="true" className={`pointer-events-none ${className}`} />;
}
