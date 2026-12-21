module.exports = {
  apps: [
    {
      name: 'Main Bot (VK/Discord)',
      script: 'yarn start:prod',
      env: {
        FORCE_COLOR: '1'
      }
    }
  ]
};
