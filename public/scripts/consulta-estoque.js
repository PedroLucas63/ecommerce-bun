const formEstoque = document.getElementById("form-consulta-estoque");
const resultadoEstoque = document.getElementById("resultado-estoque");

formEstoque.addEventListener("submit", async (e) => {
   e.preventDefault();

   const codigo = document.getElementById("codigo-estoque").value.trim();

   try {
      const response = await fetch(`/loja/produto/${encodeURIComponent(codigo)}/estoque`, {
         method: "GET",
      });

      const data = await response.json();
      resultadoEstoque.textContent = `HTTP ${response.status} ${response.statusText}\n${JSON.stringify(data, null, 2)}`;

      if (response.status === 200) {
         formEstoque.reset();
      }
   } catch (err) {
      resultadoEstoque.textContent = `Erro de conexão com a API: ${err.message}`;
   }
});
