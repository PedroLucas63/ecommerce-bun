const formVenda = document.getElementById("form-venda");
const resultadoVenda = document.getElementById("resultado-venda");
const itensContainer = document.getElementById("itens-venda-container");
const btnAdicionarItem = document.getElementById("btn-adicionar-item-venda");

function criarLinhaItem() {
   const row = document.createElement("div");
   row.className = "grid item-venda-row";
   row.innerHTML = `
      <label>
         Código do Produto (Inteiro)
         <input type="number" class="codigo-venda" step="1" placeholder="Ex: 456" required>
      </label>
      <label>
         Quantidade (Inteiro)
         <div role="group">
            <input type="number" class="quantidade-venda" step="1" placeholder="Ex: 1" required>
            <button type="button" class="secondary btn-remover-item" title="Remover item">✕</button>
         </div>
      </label>
   `;

   row.querySelector(".btn-remover-item").addEventListener("click", () => {
      row.remove();
   });

   return row;
}

btnAdicionarItem.addEventListener("click", () => {
   itensContainer.appendChild(criarLinhaItem());
});

formVenda.addEventListener("submit", async (e) => {
   e.preventDefault();

   const rows = itensContainer.querySelectorAll(".item-venda-row");
   const itens = Array.from(rows).map((row) => ({
      codigo: Number(row.querySelector(".codigo-venda").value),
      quantidade: Number(row.querySelector(".quantidade-venda").value),
   }));

   const payload = { itens };

   try {
      const response = await fetch("/loja/venda", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(payload),
      });

      const data = await response.json();
      resultadoVenda.textContent = `HTTP ${response.status} ${response.statusText}\n${JSON.stringify(data, null, 2)}`;

      if (response.status === 201) {
         formVenda.reset();
         const extraRows = itensContainer.querySelectorAll(".item-venda-row");
         extraRows.forEach((row, index) => {
            if (index > 0) row.remove();
         });
      }
   } catch (err) {
      resultadoVenda.textContent = `Erro de conexão com a API: ${err.message}`;
   }
});
