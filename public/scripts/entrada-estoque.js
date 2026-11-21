const formEntrada = document.getElementById("form-entrada");
const resultadoEntrada = document.getElementById("resultado-entrada");

formEntrada.addEventListener("submit", async (e) => {
   e.preventDefault();

   const codigo = document.getElementById("codigo-entrada").value.trim();
   const payload = {
      quantidade: Number(document.getElementById("quantidade-entrada").value),
   };

   try {
      const response = await fetch(`/loja/produto/${encodeURIComponent(codigo)}/entrada`, {
         method: "PUT",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(payload),
      });

      const data = await response.json();
      resultadoEntrada.textContent = `HTTP ${response.status} ${response.statusText}\n${JSON.stringify(data, null, 2)}`;

      if (response.status === 200) {
         formEntrada.reset();
      }
   } catch (err) {
      resultadoEntrada.textContent = `Erro de conexão com a API: ${err.message}`;
   }
});
