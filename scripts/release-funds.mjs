#!/usr/bin/env node
// scripts/release-funds.mjs
// Libera automaticamente fundos retidos apos 3 dias.
// Execute via crontab na VPS:
//   0 * * * * node /path/to/9devs/scripts/release-funds.mjs >> /var/log/9devs-release.log 2>&1

import pg from 'pg'

const { Pool } = pg

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
})

async function releaseFunds() {
  const client = await pool.connect()
  console.log(`[${new Date().toISOString()}] Verificando fundos para liberar...`)

  try {
    await client.query('BEGIN')

    // Busca transacoes retidas cujo prazo de 3 dias ja passou
    const { rows: ready } = await client.query(
      `SELECT t.id, t.seller_id, t.seller_receives, t.listing_id, l.title
       FROM transactions t
       JOIN listings l ON l.id = t.listing_id
       WHERE t.status = 'held'
         AND t.funds_held_until <= NOW()`,
    )

    if (ready.length === 0) {
      console.log('Nenhum fundo para liberar.')
      await client.query('ROLLBACK')
      return
    }

    console.log(`Liberando ${ready.length} transacao(oes)...`)

    for (const tx of ready) {
      // Atualiza status da transacao
      await client.query(
        `UPDATE transactions SET status = 'released', updated_at = NOW() WHERE id = $1`,
        [tx.id]
      )

      // Credita na carteira do vendedor
      const { rows: [seller] } = await client.query(
        `SELECT balance FROM users WHERE id = $1 FOR UPDATE`,
        [tx.seller_id]
      )

      const newBalance = parseFloat(seller.balance) + parseFloat(tx.seller_receives)

      await client.query(
        `UPDATE users SET balance = $1, updated_at = NOW() WHERE id = $2`,
        [newBalance, tx.seller_id]
      )

      // Registra movimento na carteira
      await client.query(
        `INSERT INTO wallet_movements (user_id, transaction_id, type, amount, balance_after, description)
         VALUES ($1, $2, 'release', $3, $4, $5)`,
        [
          tx.seller_id,
          tx.id,
          tx.seller_receives,
          newBalance,
          `Venda liberada: ${tx.title}`,
        ]
      )

      // Notifica vendedor
      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, 'payment', 'Pagamento liberado!', $2, '/wallet')`,
        [
          tx.seller_id,
          `R$ ${parseFloat(tx.seller_receives).toFixed(2)} referente a venda de "${tx.title}" foi creditado na sua carteira.`,
        ]
      )

      // Atualiza estatisticas do vendedor
      await client.query(
        `UPDATE users SET total_sales = total_sales + 1, updated_at = NOW() WHERE id = $1`,
        [tx.seller_id]
      )

      console.log(`  Liberado: transacao ${tx.id} | vendedor ${tx.seller_id} | R$ ${tx.seller_receives}`)
    }

    await client.query('COMMIT')
    console.log(`[${new Date().toISOString()}] Liberacao concluida.`)
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(`[${new Date().toISOString()}] ERRO ao liberar fundos:`, err)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

releaseFunds()
