const formConsultaProduto = document.getElementById("form-consulta-produto");
const resultadoConsultaProduto = document.getElementById("resultado-consulta-produto");

formConsultaProduto.addEventListener("submit", async (e) => {
   e.preventDefault();

   const codigo = document.getElementById("codigo-produto").value.trim();

   try {
      const response = await fetch(`/loja/produto/${encodeURIComponent(codigo)}`, {
         method: "GET",
      });

      const data = await response.json();
      resultadoConsultaProduto.textContent = `HTTP ${response.status} ${response.statusText}\n${JSON.stringify(data, null, 2)}`;

      if (response.status === 200) {
         formConsultaProduto.reset();
      }
   } catch (err) {
      resultadoConsultaProduto.textContent = `Erro de conexão com a API: ${err.message}`;
   }
});
