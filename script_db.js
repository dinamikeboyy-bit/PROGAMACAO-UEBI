
require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

const LIMITE_BARALHO = 12;

// LISTAR POKEMONS
async function ListarBaralho() {
    try {
        const resultado = await pool.query(
            'SELECT * FROM baralho ORDER BY id'
        );

        return resultado.rows;
    } catch (erro) {
        console.error('Erro ao listar:', erro);
        return null;
    }
}

// CONTAR POKEMONS
async function ContarBaralho() {
    try {
        const resultado = await pool.query(
            'SELECT COUNT(*)::INT AS total FROM baralho'
        );

        return resultado.rows[0].total;
    } catch (erro) {
        console.error('Erro ao contar:', erro);
        return null;
    }
}

// SALVAR POKEMON
async function SalvarBaralho(pokemon) {
    try {
        const total = await ContarBaralho();

        if (total === null) return null;

        if (total >= LIMITE_BARALHO) {
            return { erro: 'Limite de 12 Pokémon atingido!' };
        }

        const resultado = await pool.query(
            `INSERT INTO baralho
            (nome, tipo, img, cp, treinador)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                pokemon.nome,
                pokemon.tipo,
                pokemon.img,
                pokemon.cp,
                pokemon.treinador
            ]
        );

        return resultado.rows[0];

    } catch (erro) {
        console.error('Erro ao salvar:', erro);
        return null;
    }
}

// REMOVER POKEMON
async function RemoverBaralho(id) {
    try {
        const resultado = await pool.query(
            'DELETE FROM baralho WHERE id = $1 RETURNING *',
            [id]
        );

        return resultado.rows[0] || null;
    } catch (erro) {
        console.error('Erro ao remover:', erro);
        return null;
    }
}

module.exports = {
    LIMITE_BARALHO,
    ListarBaralho,
    ContarBaralho,
    SalvarBaralho,
    RemoverBaralho
};
