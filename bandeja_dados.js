import { formatar_sinal, rolar_d20 } from "./calculo_ficha.js";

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
            <span class="dica_bandeja">Clique no d20 para rolar na bandeja</span>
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
            <span class="total_final_bandeja" data-campo="total">Aguardando clique no dado...</span>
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

    let fase = "parado"; // "parado" | "rolando" | "encerrado"
    let frames_anim = 0;
    let raf_id = null;
    let flash_borda = 0;

    const dado = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: 0,
      vy: 0,
      ang: 0,
      vang: 0,
      raio: 28,
      face: 20
    };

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

    function desenhar_cena() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Sombra externa da bandeja
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;
      desenhar_hexagono(cx, cy, 144);
      ctx.fillStyle = "#c9ae85";
      ctx.fill();
      ctx.restore();

      // Borda chanfrada de madeira clara (referência visual)
      desenhar_hexagono(cx, cy, 144);
      ctx.fillStyle = "#d9c2a0";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#b5966a";
      ctx.stroke();

      // Interior em feltro vermelho/vinho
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

      // D20 estilizado
      ctx.save();
      ctx.translate(dado.x, dado.y);

      // Sombra do dado no feltro
      ctx.save();
      ctx.translate(0, 6);
      ctx.rotate(dado.ang);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = Math.cos(a) * dado.raio;
        const py = Math.sin(a) * dado.raio;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
      ctx.fill();
      ctx.restore();

      // Corpo icosaédrico simplificado
      ctx.rotate(dado.ang);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = Math.cos(a) * dado.raio;
        const py = Math.sin(a) * dado.raio;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fase === "encerrado" ? "#fff9ed" : "#f3ece0";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = fase === "parado" ? "#f59e0b" : "#1c2230";
      ctx.stroke();

      // Triângulo central do d20
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI * 2 * i) / 3 - Math.PI / 2;
        const px = Math.cos(a) * (dado.raio * 0.62);
        const py = Math.sin(a) * (dado.raio * 0.62);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(28, 34, 48, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.rotate(-dado.ang);
      ctx.fillStyle =
        fase === "encerrado" && valor_final === 20
          ? "#b45309"
          : fase === "encerrado" && valor_final === 1
            ? "#991b1b"
            : "#12151c";
      ctx.font = "800 18px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(dado.face), 0, 1);
      ctx.restore();
    }

    function passo() {
      frames_anim++;
      flash_borda = Math.max(0, flash_borda - 0.08);

      dado.x += dado.vx;
      dado.y += dado.vy;
      dado.ang += dado.vang;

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
        dado.vx = (dado.vx - 2 * dot * nx) * 0.78;
        dado.vy = (dado.vy - 2 * dot * ny) * 0.78;
        dado.vang = -dado.vang * 0.85 + (Math.random() - 0.5) * 0.14;
        flash_borda = 0.85;
      }

      dado.vx *= 0.968;
      dado.vy *= 0.968;
      dado.vang *= 0.958;

      const velocidade = Math.hypot(dado.vx, dado.vy);
      if (frames_anim % 4 === 0 && velocidade > 0.65) {
        dado.face = Math.floor(Math.random() * 20) + 1;
      }

      desenhar_cena();

      if (velocidade < 0.24 && frames_anim > 42) {
        dado.face = valor_final;
        desenhar_cena();

        fase = "encerrado";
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
        return;
      }

      raf_id = requestAnimationFrame(passo);
    }

    canvas.addEventListener("click", () => {
      if (fase !== "parado") return;
      fase = "rolando";
      frames_anim = 0;
      const angulo = Math.random() * Math.PI * 2;
      dado.vx = Math.cos(angulo) * 12;
      dado.vy = Math.sin(angulo) * 12;
      dado.vang = (Math.random() > 0.5 ? 1 : -1) * 0.38;
      el_dica.textContent = "Quicando nas bordas da bandeja...";
      el_total.textContent = "Calculando resultado...";
      raf_id = requestAnimationFrame(passo);
    });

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
