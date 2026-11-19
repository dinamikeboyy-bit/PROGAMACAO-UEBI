
let listaPokemons = [];

const inputNome = document.getElementById('nome');
const inputTipo = document.getElementById('tipo');
const inputPC = document.getElementById('pc');
const inputTreinador = document.getElementById('treinador');
const btnCadastrar = document.getElementById('btn-cadastrar');
const btnLimpar = document.getElementById('btn-limpar');
const containerCards = document.getElementById('container-cards');

const containerAviso = document.createElement('div');
containerAviso.style.cssText =
    "margin-top:15px;text-align:center;font-weight:bold;color:#ff4d4d;";

btnLimpar.parentNode.insertBefore(
    containerAviso,
    btnLimpar.nextSibling
);

const traducoesTipos = {
    fire: 'fogo', water: 'água', electric: 'elétrico',
    grass: 'grama', poison: 'venenoso', normal: 'normal',
    flying: 'voador', bug: 'inseto', ground: 'terra',
    fairy: 'fada', fighting: 'lutador', psychic: 'psíquico',
    rock: 'rocha', ice: 'gelo', ghost: 'fantasma',
    dragon: 'dragão', steel: 'aço', dark: 'sombrio'
};

const coresTipos = {
    fogo: '#ff4500', agua: '#1e90ff', 'água': '#1e90ff',
    eletrico: '#ffd700', 'elétrico': '#ffd700',
    grama: '#78c850', planta: '#78c850',
    venenoso: '#a040a0', normal: '#a8a878',
    voador: '#c4c4c4', inseto: '#a8b820',
    terra: '#e0c068', fada: '#ee99ac',
    lutador: '#c03028', psíquico: '#f85888',
    rocha: '#b8a038', gelo: '#98d8d8',
    fantasma: '#705898', dragão: '#7038f8',
    aço: '#b8b8d0', sombrio: '#705848'
};

// TRADUZIR TIPOS
function traduzirTipo(tipoIngles) {
    const limpo = tipoIngles.trim().toLowerCase();
    return traducoesTipos[limpo] || limpo;
}

// OBTER COR DO TIPO
function obterCorTipo(tipo) {
    const limpo = tipo.trim().toLowerCase();

    for (const chave in coresTipos) {
        if (limpo.includes(chave)) {
            return coresTipos[chave];
        }
    }

    return '#a8a878';
}

// ESCAPAR TEXTO HTML
function escaparHTML(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caractere]);
}

// BUSCAR DADOS NA POKEAPI
async function obterDadosPokemon(nome) {
    try {
        const resposta = await fetch(
            `https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(nome.trim().toLowerCase())}`
        );

        if (!resposta.ok) return null;

        const dados = await resposta.json();

        const tiposTraduzidos = dados.types.map(t =>
            traduzirTipo(t.type.name)
        );

        let pcBase = dados.stats[0].base_stat * 5;

        if (pcBase <= 100) {
            pcBase = Math.floor(Math.random() * 400) + 105;
        }

        return {
            tipos: tiposTraduzidos,
            pc: pcBase,
            foto: dados.sprites.other['official-artwork'].front_default
                || dados.sprites.front_default,
            valido: true
        };

    } catch (erro) {
        console.error('Erro na PokeAPI:', erro);
        return null;
    }
}

// PREENCHER TIPO E PC AUTOMATICAMENTE
inputNome.addEventListener('blur', async () => {
    const nome = inputNome.value.trim();

    if (!nome) return;

    const dados = await obterDadosPokemon(nome);

    if (dados && dados.valido) {
        inputTipo.value = dados.tipos.join(' / ');
        inputPC.value = dados.pc;
    }
});

// CARREGAR POKEMONS DO NEON
async function carregarBaralho() {
    try {
        containerAviso.textContent = 'Carregando Pokémon...';

        const resposta = await fetch('/api/baralho');

        if (!resposta.ok) {
            throw new Error('Não foi possível buscar os Pokémon.');
        }

        listaPokemons = await resposta.json();

        await renderizarCards();

    } catch (erro) {
        console.error('Erro ao carregar baralho:', erro);

        containerAviso.textContent =
            'Erro ao carregar os Pokémon do banco de dados.';
    }
}

// RENDERIZAR CARTAS
async function renderizarCards() {
    containerCards.innerHTML = '';
    containerAviso.innerHTML = '';

    if (listaPokemons.length === 0) {
        containerAviso.textContent = 'Seu baralho está vazio!';
        return;
    }

    listaPokemons.sort((a, b) =>
        Number(b.cp) - Number(a.cp)
    );

    for (let i = 0; i < listaPokemons.length; i++) {
        const p = listaPokemons[i];

        const pokeData = await obterDadosPokemon(p.nome);

        const foto = p.img || (pokeData && pokeData.foto);

        if (!foto) {
            containerAviso.textContent =
                `Imagem não encontrada para: ${p.nome}`;
        }

        const ehCampeao = i === 0;

        const card = document.createElement('div');

        card.className =
            `card-pokemon ${ehCampeao ? 'card-campeao' : ''}`;

        const listaTipos = (p.tipo || '').split('/').map(t => t.trim());

        if (listaTipos.length > 1) {
            const cor1 = obterCorTipo(listaTipos[0]);
            const cor2 = obterCorTipo(listaTipos[1]);

            card.style.background =
                `linear-gradient(135deg, ${cor1}, ${cor2})`;
        } else {
            card.style.background =
                obterCorTipo(listaTipos[0] || '');
        }

        card.innerHTML = `
            <button type="button" class="btn-remover">x</button>

            ${foto ? `
                <img src="${escaparHTML(foto)}"
                     alt="${escaparHTML(p.nome)}">
            ` : ''}

            <div class="card-details">
                <h3>${escaparHTML(p.nome)}</h3>

                <p><strong>Tipo:</strong>
                    ${escaparHTML(p.tipo)}
                </p>

                <p class="${ehCampeao ? 'pc-destaque' : ''}">
                    <strong>PC:</strong> ${Number(p.cp)}
                </p>

                <p><strong>Treinador:</strong>
                    ${escaparHTML(p.treinador || 'Sem treinador')}
                </p>
            </div>
        `;

        // REMOVER DO BANCO
        card.querySelector('.btn-remover').addEventListener(
            'click',
            async () => {
                await removerPokemon(p.id);
            }
        );

        containerCards.appendChild(card);
    }
}

// CADASTRAR POKEMON NO NEON
btnCadastrar.addEventListener('click', async (event) => {
    event.preventDefault();

    const nome = inputNome.value.trim();
    const tipo = inputTipo.value.trim();
    const cp = Number(inputPC.value);
    const treinador = inputTreinador.value.trim() || 'Sem treinador';

    if (!nome || !tipo || !inputPC.value || !Number.isFinite(cp) || cp <= 0) {
        alert('Preencha Nome, Tipo e PC corretamente!');
        return;
    }

    try {
        btnCadastrar.disabled = true;

        const pokeData = await obterDadosPokemon(nome);

        const resposta = await fetch('/api/baralho', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nome,
                tipo,
                cp,
                img: pokeData?.foto || '',
                treinador
            })
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.erro || 'Erro ao cadastrar Pokémon.');
        }

        alert(`${nome} foi salvo no banco de dados!`);

        // ATUALIZAR CARTAS COM OS DADOS DO BANCO
        await carregarBaralho();

        inputNome.value = '';
        inputTipo.value = '';
        inputPC.value = '';
        inputTreinador.value = '';

    } catch (erro) {
        console.error('Erro ao cadastrar:', erro);
        alert(erro.message);

    } finally {
        btnCadastrar.disabled = false;
    }
});

// REMOVER POKEMON DO NEON
async function removerPokemon(id) {
    if (!confirm('Deseja realmente remover este Pokémon?')) {
        return;
    }

    try {
        const resposta = await fetch(`/api/baralho/${id}`, {
            method: 'DELETE'
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.erro || 'Erro ao remover Pokémon.');
        }

        await carregarBaralho();

    } catch (erro) {
        console.error('Erro ao remover:', erro);
        alert(erro.message);
    }
}

// LIMPAR CAMPOS DO FORMULÁRIO
// Não apaga os Pokémon que estão salvos no banco.
btnLimpar.addEventListener('click', (event) => {
    event.preventDefault();

    inputNome.value = '';
    inputTipo.value = '';
    inputPC.value = '';
    inputTreinador.value = '';

    containerAviso.textContent = '';
});

// CARREGAR AUTOMATICAMENTE AO ABRIR A PÁGINA
carregarBaralho();
