const form = document.getElementById("form-cadastro");
const resultado = document.getElementById("resultado-cadastro");

form.addEventListener("submit", async (e) => {
   e.preventDefault();

   const payload = {
      codigo: Number(document.getElementById("codigo").value),
      preco: Number(document.getElementById("preco").value),
      estoque: Number(document.getElementById("estoque-inicial").value ?? 0),
      tipo: document.getElementById("tipo").value,
   };

   try {
      const response = await fetch("/loja/produto", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(payload),
      });

      const data = await response.json();
      resultado.textContent = `HTTP ${response.status} ${response.statusText}\n${JSON.stringify(data, null, 2)}`;

      if (response.status === 201) {
         form.reset();
      }
   } catch (err) {
      resultado.textContent = `Erro de conexão com a API: ${err.message}`;
   }
});