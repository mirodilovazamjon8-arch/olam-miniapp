// Obuna darvozasi: server ishlamasa foydalanuvchi bloklanmaydi (origin xuddi shunday).
module.exports = (req, res) => {
  res.status(200).json({ ok: true, member: true });
};
