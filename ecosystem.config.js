module.exports = {
  apps: [
    {
      name: '9devs',
      script: 'node_modules/.bin/next',
      args: 'start',
      cwd: '/var/www/9devs',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
        // InfinitePay — preencha com seus valores reais
        INFINITEPAY_HANDLE: process.env.INFINITEPAY_HANDLE || '',
        INFINITEPAY_API_KEY: process.env.INFINITEPAY_API_KEY || '',
        INFINITEPAY_WEBHOOK_SECRET: process.env.INFINITEPAY_WEBHOOK_SECRET || '',
      },
      error_file: '/var/log/pm2/9devs-error.log',
      out_file: '/var/log/pm2/9devs-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      max_memory_restart: '1G',
      autorestart: true,
      watch: false,
    },
  ],
}
