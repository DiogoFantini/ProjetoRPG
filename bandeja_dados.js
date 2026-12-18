import { formatar_sinal, rolar_d20 } from "./calculo_ficha.js";

const PHI = (1 + Math.sqrt(5)) / 2;

const VERTICES_ICOSAEDRO = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
});

const FACES_ICOSAEDRO = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
];

function criar_resultado_formatado({
  tipo_teste,
  chave_teste,
  nome_teste,
  dado,
  bonus
}) {
  const bonus_num = Number(bonus) || 0;
  const total = dado + bonus_num;

  return {
    tipo_teste,
    chave_teste,
    nome_teste,
    dado,
    bonus: bonus_num,
    total,
    formula: `1d20 (${dado}) ${formatar_sinal(bonus_num)} = ${total}`
  };
}

function rotacionar_ponto([x, y, z], rx, ry, rz) {
  // Rotação em X
  let y1 = y * Math.cos(rx) - z * Math.sin(rx);
  let z1 = y * Math.sin(rx) + z * Math.cos(rx);
  let x1 = x;

  // Rotação em Y
  let x2 = x1 * Math.cos(ry) + z1 * Math.sin(ry);
  let z2 = -x1 * Math.sin(ry) + z1 * Math.cos(ry);
  let y2 = y1;

  // Rotação em Z
  let x3 = x2 * Math.cos(rz) - y2 * Math.sin(rz);
  let y3 = x2 * Math.sin(rz) + y2 * Math.cos(rz);
  let z3 = z2;

  return [x3, y3, z3];
}

function normalizar_angulo(ang) {
  let a = (ang + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

export function abrir_bandeja_d20({
  tipo_teste = "pericia",
  chave_teste = "percepcao",
  nome_teste = "Percepção",
  bonus = 0,
  cd = null,
  sortear_dado = rolar_d20
}) {
  return new Promise((resolve) => {
    const bonus_num = Number(bonus) || 0;
    const valor_final = Math.max(1, Math.min(20, Number(sortear_dado()) || 1));

    const overlay = document.createElement("div");
    overlay.className = "overlay_bandeja_dados";
    overlay.innerHTML = `
      <div class="cartao_bandeja_dados" role="dialog" aria-modal="true" aria-label="Bandeja de dados d20">
        <header class="topo_bandeja">
          <div>
            <strong class="titulo_bandeja">${nome_teste}</strong>
            <span class="dica_bandeja">Clique no d20 ou arraste e solte para lançar</span>
          </div>
          ${cd !== null ? `<span class="cd_bandeja">CD ${cd}</span>` : ""}
        </header>

        <div class="palco_bandeja">
          <canvas class="canvas_bandeja" width="460" height="310"></canvas>
        </div>

        <footer class="rodape_resultado_bandeja">
          <div class="detalhe_calculo">
            <span class="chip_dado" data-campo="dado">d20: —</span>
            <span class="chip_bonus">Bônus: ${formatar_sinal(bonus_num)}</span>
            ${cd !== null ? `<span class="chip_cd">CD: ${cd}</span>` : ""}
          </div>
          <div class="linha_acao_resultado">
            <span class="total_final_bandeja" data-campo="total">Clique ou arraste o d20 para rolar...</span>
            <button type="button" class="botao_confirmar_bandeja oculto">
              Confirmar resultado
            </button>
          </div>
        </footer>
      </div>
    `;

    document.body.appendChild(overlay);

    const canvas = overlay.querySelector(".canvas_bandeja");
    const ctx = canvas.getContext("2d");
    const el_dado = overlay.querySelector('[data-campo="dado"]');
    const el_total = overlay.querySelector('[data-campo="total"]');
    const el_dica = overlay.querySelector(".dica_bandeja");
    const btn_confirmar = overlay.querySelector(".botao_confirmar_bandeja");

    let fase = "parado"; // "parado" | "arrastando" | "rolando" | "encaixando" | "encerrado"
    let frames_anim = 0;
    let raf_id = null;
    let flash_borda = 0;
    let contador_faces = 0;
    let face_frontal_idx = 0;

    let arraste = {
      ativo: false,
      pointer_id: null,
      inicio_x: 0,
      inicio_y: 0,
      atual_x: 0,
      atual_y: 0,
      ultimo_x: 0,
      ultimo_y: 0,
      ultimo_tempo: 0,
      vx_gesto: 0,
      vy_gesto: 0
    };

    const dado = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      z_salto: 0,
      vz_salto: 0,
      vx: 0,
      vy: 0,
      rx: 0.35,
      ry: -0.45,
      rz: 0.1,
      vrx: 0,
      vry: 0,
      vrz: 0,
      raio: 34,
      face_visivel: 20
    };

    const luz = (() => {
      const l = [0.45, -0.65, 0.62];
      const len = Math.hypot(...l) || 1;
      return l.map((v) => v / len);
    })();

    function converter_ponteiro_canvas(evento) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((evento.clientX - rect.left) * canvas.width) / rect.width,
        y: ((evento.clientY - rect.top) * canvas.height) / rect.height
      };
    }

    function desenhar_hexagono(cx, cy, raio) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angulo = (Math.PI / 3) * i - Math.PI / 6;
        const x = cx + Math.cos(angulo) * raio;
        const y = cy + Math.sin(angulo) * raio;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    function desenhar_d20_3d() {
      const escala = dado.raio * (1 + dado.z_salto * 0.012);
      const centro_y = dado.y - dado.z_salto;

      // Sombra projetada no feltro (afasta e suaviza quando o dado quica no ar)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        dado.x + dado.z_salto * 0.25,
        dado.y + 10,
        dado.raio * Math.max(0.55, 0.95 - dado.z_salto * 0.012),
        dado.raio * Math.max(0.35, 0.62 - dado.z_salto * 0.008),
        0,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.14, 0.42 - dado.z_salto * 0.008)})`;
      ctx.fill();
      ctx.restore();

      const rotados = VERTICES_ICOSAEDRO.map((v) =>
        rotacionar_ponto(v, dado.rx, dado.ry, dado.rz)
      );

      const faces_projetadas = [];
      FACES_ICOSAEDRO.forEach((indices, idx) => {
        const [i0, i1, i2] = indices;
        const p0 = rotados[i0];
        const p1 = rotados[i1];
        const p2 = rotados[i2];

        const ux = p1[0] - p0[0];
        const uy = p1[1] - p0[1];
        const uz = p1[2] - p0[2];
        const vx = p2[0] - p0[0];
        const vy = p2[1] - p0[1];
        const vz = p2[2] - p0[2];

        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const nlen = Math.hypot(nx, ny, nz) || 1;
        nx /= nlen;
        ny /= nlen;
        nz /= nlen;

        // Backface culling
        if (nz <= 0.02) return;

        const media_z = (p0[2] + p1[2] + p2[2]) / 3;
        const difusa = Math.max(0, nx * luz[0] + ny * luz[1] + nz * luz[2]);
        const brilho = 0.56 + difusa * 0.44;

        faces_projetadas.push({
          idx,
          media_z,
          brilho,
          pts: [p0, p1, p2].map(([x, y, z]) => {
            const persp = 1 / (1 - z * 0.24);
            return [dado.x + x * escala * persp, centro_y + y * escala * persp];
          })
        });
      });

      faces_projetadas.sort((a, b) => a.media_z - b.media_z);

      let melhor_face = faces_projetadas[faces_projetadas.length - 1];

      faces_projetadas.forEach((face) => {
        const [a, b, c] = face.pts;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.closePath();

        const base_r = Math.round(238 * face.brilho);
        const base_g = Math.round(224 * face.brilho);
        const base_b = Math.round(196 * face.brilho);
        ctx.fillStyle = `rgb(${base_r}, ${base_g}, ${base_b})`;
        ctx.fill();

        ctx.lineWidth = 1.25;
        ctx.strokeStyle = "rgba(38, 28, 18, 0.55)";
        ctx.stroke();
      });

      if (melhor_face && (fase === "parado" || fase === "arrastando" || fase === "encerrado")) {
        face_frontal_idx = melhor_face.idx;
        const [a, b, c] = melhor_face.pts;
        const gx = (a[0] + b[0] + c[0]) / 3;
        const gy = (a[1] + b[1] + c[1]) / 3;

        const numero = fase === "encerrado" ? valor_final : 20;
        ctx.save();
        ctx.font = "800 16px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle =
          fase === "encerrado" && valor_final === 20
            ? "#b45309"
            : fase === "encerrado" && valor_final === 1
              ? "#991b1b"
              : "#181410";
        ctx.fillText(String(numero), gx, gy);
        ctx.restore();
      }

    }

    function desenhar_cena() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;
      desenhar_hexagono(cx, cy, 144);
      ctx.fillStyle = "#c9ae85";
      ctx.fill();
      ctx.restore();

      desenhar_hexagono(cx, cy, 144);
      ctx.fillStyle = "#d9c2a0";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#b5966a";
      ctx.stroke();

      desenhar_hexagono(cx, cy, 121);
      const grad = ctx.createRadialGradient(cx, cy - 20, 12, cx, cy, 130);
      grad.addColorStop(0, "#9b2638");
      grad.addColorStop(1, "#671522");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.lineWidth = 6;
      ctx.strokeStyle =
        flash_borda > 0
          ? `rgba(245, 158, 11, ${Math.min(1, flash_borda)})`
          : "#480e18";
      ctx.stroke();

      if (fase === "arrastando") {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(dado.x, dado.y);
        ctx.lineTo(arraste.atual_x, arraste.atual_y);
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "rgba(255, 249, 237, 0.72)";
        ctx.stroke();
        ctx.restore();
      }

      desenhar_d20_3d();
    }

    function concluir_rolagem() {
      fase = "encerrado";
      dado.z_salto = 0;
      dado.vz_salto = 0;
      dado.vx = 0;
      dado.vy = 0;
      dado.vrx = 0;
      dado.vry = 0;
      dado.vrz = 0;
      dado.face_visivel = valor_final;
      desenhar_cena();

      const resultado = criar_resultado_formatado({
        tipo_teste,
        chave_teste,
        nome_teste,
        dado: valor_final,
        bonus: bonus_num
      });

      el_dado.textContent = `d20: ${valor_final}`;
      const status_cd =
        cd !== null ? (resultado.total >= cd ? " • Sucesso" : " • Falha") : "";
      el_total.textContent = `Total: ${resultado.total} (${resultado.formula})${status_cd}`;
      el_dica.textContent = "Rolagem concluída — confirme para enviar ao Mestre.";
      btn_confirmar.classList.remove("oculto");
      overlay.dataset.resultadoJson = JSON.stringify(resultado);
    }

    function iniciar_lancamento(vx_inicial, vy_inicial) {
      fase = "rolando";
      frames_anim = 0;
      contador_faces = 0;

      const magnitude = Math.hypot(vx_inicial, vy_inicial);
      const angulo =
        magnitude > 0.01
          ? Math.atan2(vy_inicial, vx_inicial)
          : Math.random() * Math.PI * 2;
      const velocidade_alvo = Math.max(11, Math.min(18, magnitude || 14.5));

      dado.vx = Math.cos(angulo) * velocidade_alvo;
      dado.vy = Math.sin(angulo) * velocidade_alvo;
      dado.vz_salto = 4.2;

      dado.vrx = (Math.random() > 0.5 ? 1 : -1) * 0.24;
      dado.vry = (Math.random() > 0.5 ? 1 : -1) * 0.28;
      dado.vrz = (Math.random() > 0.5 ? 1 : -1) * 0.16;

      el_dica.textContent = "Tombando e quicando na bandeja...";
      el_total.textContent = "Rolando o d20...";

      if (raf_id) cancelAnimationFrame(raf_id);
      raf_id = requestAnimationFrame(passo);
    }

    function passo() {
      frames_anim++;
      flash_borda = Math.max(0, flash_borda - 0.06);

      if (fase === "encaixando") {
        dado.rx += normalizar_angulo(0.22 - dado.rx) * 0.16;
        dado.ry += normalizar_angulo(-0.18 - dado.ry) * 0.16;
        dado.rz += normalizar_angulo(0 - dado.rz) * 0.16;
        dado.x += (canvas.width / 2 - dado.x) * 0.12;
        dado.y += (canvas.height / 2 - dado.y) * 0.12;

        desenhar_cena();
        if (frames_anim >= 225) {
          concluir_rolagem();
          return;
        }
        raf_id = requestAnimationFrame(passo);
        return;
      }

      dado.x += dado.vx;
      dado.y += dado.vy;

      // Salto/quique vertical (eixo Z simulado)
      dado.vz_salto -= 0.26;
      dado.z_salto += dado.vz_salto;
      if (dado.z_salto <= 0) {
        dado.z_salto = 0;
        if (Math.abs(dado.vz_salto) > 1.0) {
          dado.vz_salto = Math.abs(dado.vz_salto) * 0.55;
          dado.vrx *= 0.85;
          dado.vry *= 0.85;
        } else {
          dado.vz_salto = 0;
        }
      }

      dado.rx += dado.vrx;
      dado.ry += dado.vry;
      dado.rz += dado.vrz;

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const limite_raio = 114 - dado.raio * 0.72;
      const dx = dado.x - cx;
      const dy = dado.y - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > limite_raio) {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        dado.x = cx + nx * limite_raio;
        dado.y = cy + ny * limite_raio;

        const dot = dado.vx * nx + dado.vy * ny;
        dado.vx = (dado.vx - 2 * dot * nx) * 0.86;
        dado.vy = (dado.vy - 2 * dot * ny) * 0.86;
        dado.vrx = -dado.vrx * 0.88 + (Math.random() - 0.5) * 0.14;
        dado.vry = -dado.vry * 0.88 + (Math.random() - 0.5) * 0.14;
        dado.vz_salto = Math.max(dado.vz_salto, 2.2);
        flash_borda = 0.9;
      }

      const atrito = frames_anim < 110 ? 0.988 : 0.975;
      dado.vx *= atrito;
      dado.vy *= atrito;
      dado.vrx *= 0.978;
      dado.vry *= 0.978;
      dado.vrz *= 0.972;

      const velocidade = Math.hypot(dado.vx, dado.vy);

      desenhar_cena();

      if (velocidade < 0.42 && dado.z_salto <= 0.3 && frames_anim >= 180) {
        fase = "encaixando";
      }

      raf_id = requestAnimationFrame(passo);
    }

    canvas.style.touchAction = "none";

    canvas.addEventListener("pointerdown", (evento) => {
      if (fase !== "parado") return;
      const pos = converter_ponteiro_canvas(evento);
      canvas.setPointerCapture(evento.pointerId);

      fase = "arrastando";
      arraste = {
        ativo: true,
        pointer_id: evento.pointerId,
        inicio_x: pos.x,
        inicio_y: pos.y,
        atual_x: pos.x,
        atual_y: pos.y,
        ultimo_x: pos.x,
        ultimo_y: pos.y,
        ultimo_tempo: performance.now(),
        vx_gesto: 0,
        vy_gesto: 0
      };
      el_dica.textContent = "Solte para lançar o d20...";
      desenhar_cena();
    });

    canvas.addEventListener("pointermove", (evento) => {
      if (!arraste.ativo || evento.pointerId !== arraste.pointer_id) return;
      const pos = converter_ponteiro_canvas(evento);
      const agora = performance.now();
      const dt = Math.max(8, agora - arraste.ultimo_tempo);

      arraste.vx_gesto = ((pos.x - arraste.ultimo_x) / dt) * 16;
      arraste.vy_gesto = ((pos.y - arraste.ultimo_y) / dt) * 16;
      arraste.atual_x = pos.x;
      arraste.atual_y = pos.y;
      arraste.ultimo_x = pos.x;
      arraste.ultimo_y = pos.y;
      arraste.ultimo_tempo = agora;

      desenhar_cena();
    });

    function finalizar_pointer(evento) {
      if (!arraste.ativo || evento.pointerId !== arraste.pointer_id) return;
      arraste.ativo = false;

      const deslocamento = Math.hypot(
        arraste.atual_x - arraste.inicio_x,
        arraste.atual_y - arraste.inicio_y
      );

      if (deslocamento < 12) {
        iniciar_lancamento(0, 0);
      } else {
        const dx_total = arraste.atual_x - arraste.inicio_x;
        const dy_total = arraste.atual_y - arraste.inicio_y;
        const vx = Math.abs(arraste.vx_gesto) > 1.5 ? arraste.vx_gesto : dx_total * 0.16;
        const vy = Math.abs(arraste.vy_gesto) > 1.5 ? arraste.vy_gesto : dy_total * 0.16;
        iniciar_lancamento(vx, vy);
      }
    }

    canvas.addEventListener("pointerup", finalizar_pointer);
    canvas.addEventListener("pointercancel", finalizar_pointer);

    btn_confirmar.addEventListener("click", () => {
      if (raf_id) cancelAnimationFrame(raf_id);
      const resultado = overlay.dataset.resultadoJson
        ? JSON.parse(overlay.dataset.resultadoJson)
        : criar_resultado_formatado({
            tipo_teste,
            chave_teste,
            nome_teste,
            dado: valor_final,
            bonus: bonus_num
          });
      overlay.remove();
      resolve(resultado);
    });

    desenhar_cena();
  });
}
