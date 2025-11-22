
let cardContainer = document.querySelector(".card-container");
let campoBusca = document.querySelector("#campo-busca");
let botaoBusca = document.querySelector("#botao-busca");
let themeToggleButton = document.querySelector("#theme-toggle");
let dadosIniciais = []; // Armazena os dados do JSON

//aqui vai a api key(no meu caso é de geolocalização ai vai mostrar qualquer lugar digitado pelo usuario)
const minhaApiKey = "5fdbb629f8534e4bbe90bf6531c5e2aa";

function renderizarCards(dados) {
    cardContainer.innerHTML = ""; // Limpa os cards existentes antes de renderizar novos

    // Se não houver dados (seja um array vazio ou um objeto nulo), exibe uma mensagem
    if (!dados || (Array.isArray(dados) && dados.length === 0)) {
        cardContainer.innerHTML = `<p class="mensagem-erro">Nenhum resultado encontrado. Tente um termo de busca diferente.</p>`;
        return;
    }

    // Garante que sempre trabalhamos com um array para poder usar o loop
    const dadosParaRenderizar = Array.isArray(dados) ? dados : [dados];

    for (const dado of dadosParaRenderizar) {
        let article = document.createElement("article");
        article.classList.add("card");

        // Verifica se o dado veio da API ou do JSON local para ajustar os rótulos
        const isApiData = dado.link.includes('/Search?q='); // A busca da API gera um link de pesquisa
        const oQueFazerLabel = isApiData ? 'O que fazer (sugestões):' : 'O que fazer:';
        const baresPubLabel = isApiData ? 'Bares e Pubs (sugestões):' : 'Bares e Pubs:';
        const linkLabel = isApiData ? 'Ver no TripAdvisor' : 'Mais informações';

        article.innerHTML = `
        <h2>${dado.lugar}</h2>
        <strong>${oQueFazerLabel}</strong>
        <p>${dado.oquefazer}</p>
        <strong>${baresPubLabel}</strong>
        <p>${dado.barespub}</p>
        <a href="${dado.link}" target="_blank">${linkLabel}</a>
        `
        cardContainer.appendChild(article);
    }
}

async function buscar() {
    const termoBusca = campoBusca.value.toLowerCase();
    if (!termoBusca) {
        renderizarCards(dadosIniciais); // Se a busca for limpa, mostra as capitais novamente
        return;
    }

    cardContainer.innerHTML = `<p class="mensagem-info">Buscando informações sobre "${termoBusca}"...</p>`;

    try {
        // 1. Geocoding: Encontrar o lugar e suas coordenadas
        const geocodingUrl = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(termoBusca)}&lang=pt&filter=countrycode:br&format=json&apiKey=${minhaApiKey}`;
        const respostaGeo = await fetch(geocodingUrl);
        const dadosGeo = await respostaGeo.json();

        if (!dadosGeo.results || dadosGeo.results.length === 0) {
            renderizarCards(null); // Chama renderizar com null para mostrar msg de erro
            return;
        }

        const lugarEncontrado = dadosGeo.results[0];
        const lat = lugarEncontrado.lat;
        const lon = lugarEncontrado.lon;

        // 2. Places: Encontrar "O que fazer" (turismo)
        const oQueFazerUrl = `https://api.geoapify.com/v2/places?categories=tourism.attraction&filter=circle:${lon},${lat},5000&bias=proximity:${lon},${lat}&limit=5&lang=pt&apiKey=${minhaApiKey}`;
        const respostaOQueFazer = await fetch(oQueFazerUrl);
        const dadosOQueFazer = await respostaOQueFazer.json();
        const listaOQueFazer = dadosOQueFazer.features.map(feature => feature.properties.name).join(', ') || "Não encontramos sugestões automáticas.";

        // 3. Places: Encontrar "Bares e Pubs"
        const baresUrl = `https://api.geoapify.com/v2/places?categories=catering.bar,catering.pub&filter=circle:${lon},${lat},5000&bias=proximity:${lon},${lat}&limit=5&lang=pt&apiKey=${minhaApiKey}`;
        const respostaBares = await fetch(baresUrl);
        const dadosBares = await respostaBares.json();
        const listaBares = dadosBares.features.map(feature => feature.properties.name).join(', ') || "Não encontramos sugestões automáticas.";

        // 4. Montar o objeto de dados para o card
        const dadosParaCard = {
            lugar: lugarEncontrado.formatted,
            oquefazer: listaOQueFazer,
            barespub: listaBares,
            link: `https://www.tripadvisor.com.br/Search?q=${encodeURIComponent(termoBusca)}` // Link para o TripAdvisor
        };

        renderizarCards(dadosParaCard);

    } catch (error) {
        console.error("Falha ao buscar dados da API:", error);
        cardContainer.innerHTML = `<p class="mensagem-erro">Ocorreu um erro ao buscar as informações. Tente novamente.</p>`;
    }
}

async function carregarCapitaisIniciais() {
    try {
        const resposta = await fetch("data.json");
        dadosIniciais = await resposta.json();
        renderizarCards(dadosIniciais);
    } catch (error) {
        console.error("Falha ao carregar dados iniciais:", error);
        cardContainer.innerHTML = `<p class="mensagem-erro">Não foi possível carregar a lista de capitais.</p>`;
    }
}

// Adiciona o listener para o campo de busca (pressionar Enter)
campoBusca.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        buscar();
    }
});
// Adiciona o listener para o clique no botão
botaoBusca.addEventListener("click", buscar);

// Carrega os cards das capitais assim que a página é aberta
carregarCapitaisIniciais();

// Lógica para o botão de alternância de tema
themeToggleButton.addEventListener("click", () => {
    const body = document.body;
    const currentTheme = body.getAttribute('data-theme');
    if (currentTheme === 'dark') {
        body.removeAttribute('data-theme');
        themeToggleButton.textContent = '🌙'; // Lua para ativar modo escuro
    } else {
        body.setAttribute('data-theme', 'dark');
        themeToggleButton.textContent = '☀️'; // Sol para ativar modo claro
    }
});
