const formReajuste = document.getElementById("form-reajuste");
const resultadoReajuste = document.getElementById("resultado-reajuste");

formReajuste.addEventListener("submit", async (e) => {
   e.preventDefault();

   const payload = {
      taxa: Number(document.getElementById("taxa-reajuste").value),
   };

   try {
      const response = await fetch("/loja/produto/reajuste", {
         method: "PUT",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(payload),
      });

      const data = await response.json();
      resultadoReajuste.textContent = `HTTP ${response.status} ${response.statusText}\n${JSON.stringify(data, null, 2)}`;

      if (response.status === 200) {
         formReajuste.reset();
      }
   } catch (err) {
      resultadoReajuste.textContent = `Erro de conexão com a API: ${err.message}`;
   }
});
