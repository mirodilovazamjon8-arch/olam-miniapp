// Mars shahri konfiguratsiyasi (asl worker saqlangan).
module.exports = (req, res) => {
  res.status(200).json({ ws: 'wss://playrell-mars.timaau90.workers.dev/mars' });
};
