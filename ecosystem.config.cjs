// PM2: finance.zevtabs.mn → Nginx → 127.0.0.1:3010
// Нууц утгыг энд бичихгүй: Next нь ажиллах хавтасны .env-ийг өөрөө уншина.
module.exports = {
  apps: [
    {
      name: "zevfinance",
      cwd: __dirname,
      // npm-ээр дамжуулахгүй: pm2-ийн SIGINT шууд Next-д очиж зөв унтарна
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3010 -H 127.0.0.1",
      env: { NODE_ENV: "production" },
      instances: 1,
      autorestart: true,
      max_memory_restart: "700M",
      kill_timeout: 10000,
      time: true,
    },
  ],
};
