const formSaida = document.getElementById("form-saida-estoque");
const resultadoSaida = document.getElementById("resultado-saida-estoque");

formSaida.addEventListener("submit", async (e) => {
   e.preventDefault();

   const codigo = Number(document.getElementById("codigo-saida-produto").value);
   const payload = {
      quantidade: Number(document.getElementById("quantidade-saida").value),
   };

   try {
      const response = await fetch(`/loja/produto/${encodeURIComponent(codigo)}/saida`, {
         method: "PUT",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(payload),
      });

      const data = await response.json();
      resultadoSaida.textContent = `HTTP ${response.status} ${response.statusText}\n${JSON.stringify(data, null, 2)}`;

      if (response.status === 200) {
         formSaida.reset();
      }
   } catch (err) {
      resultadoSaida.textContent = `Erro de conexão com a API: ${err.message}`;
   }
});
