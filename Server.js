
require('dotenv').config();

const http = require('http');
const fs = require('fs');
const path = require('path');

const {
    ListarBaralho,
    ContarBaralho,
    SalvarBaralho,
    RemoverBaralho
} = require('./script_db.js');

const PORTA = process.env.PORT || 3002;

const arquivos = {
    '/': { arquivo: 'index.html', tipo: 'text/html; charset=utf-8' },
    '/index.html': { arquivo: 'index.html', tipo: 'text/html; charset=utf-8' },
    '/style.css': { arquivo: 'style.css', tipo: 'text/css; charset=utf-8' },
    '/script.js': { arquivo: 'script.js', tipo: 'text/javascript; charset=utf-8' }
};

function responderJSON(res, status, dados) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8'
    });

    res.end(JSON.stringify(dados));
}

function lerCorpo(req) {
    return new Promise((resolve, reject) => {
        let corpo = '';

        req.on('data', pedaco => corpo += pedaco);

        req.on('end', () => {
            try {
                resolve(JSON.parse(corpo || '{}'));
            } catch (erro) {
                reject(erro);
            }
        });
    });
}

const servidor = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const rota = url.pathname;

    try {

        // LISTAR POKEMONS
        if (rota === '/api/baralho' && req.method === 'GET') {
            const linhas = await ListarBaralho();

            if (linhas === null) {
                return responderJSON(res, 500, {
                    erro: 'Falha ao consultar o banco'
                });
            }

            return responderJSON(res, 200, linhas);
        }

        // CONTAR POKEMONS
        if (rota === '/api/contar' && req.method === 'GET') {
            const total = await ContarBaralho();

            if (total === null) {
                return responderJSON(res, 500, {
                    erro: 'Falha ao contar Pokémon'
                });
            }

            return responderJSON(res, 200, { total });
        }

        // CADASTRAR POKEMON
        if (rota === '/api/baralho' && req.method === 'POST') {
            const pokemon = await lerCorpo(req);
            const salvo = await SalvarBaralho(pokemon);

            if (salvo === null) {
                return responderJSON(res, 500, {
                    erro: 'Falha ao salvar Pokémon'
                });
            }

            if (salvo.erro) {
                return responderJSON(res, 400, salvo);
            }

            return responderJSON(res, 201, salvo);
        }

        // REMOVER POKEMON
        if (rota.startsWith('/api/baralho/') && req.method === 'DELETE') {
            const id = Number(rota.split('/').pop());

            if (!Number.isInteger(id) || id <= 0) {
                return responderJSON(res, 400, {
                    erro: 'ID inválido'
                });
            }

            const removido = await RemoverBaralho(id);

            if (!removido) {
                return responderJSON(res, 404, {
                    erro: 'Pokémon não encontrado'
                });
            }

            return responderJSON(res, 200, removido);
        }

        // ARQUIVOS DO SITE
        const arquivo = arquivos[rota];

        if (arquivo) {
            res.writeHead(200, {
                'Content-Type': arquivo.tipo
            });

            return fs.createReadStream(
                path.join(__dirname, arquivo.arquivo)
            ).pipe(res);
        }

        res.writeHead(404);
        res.end('Página não encontrada');

    } catch (erro) {
        console.error(erro);

        responderJSON(res, 500, {
            erro: 'Erro interno do servidor'
        });
    }
});

servidor.listen(PORTA, () => {
    console.log(`Arena Pokemon em http://localhost:${PORTA}`);
});
