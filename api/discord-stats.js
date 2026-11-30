export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=30');

  try {
    const response = await fetch('https://discord.com/api/v10/invites/VDTPngkffd?with_counts=true', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      }
    });

    if (!response.ok) {
      throw new Error(`Discord API responded with status ${response.status}`);
    }

    const data = await response.json();
    return res.status(200).json({
      members: data.approximate_member_count || 539,
      online: data.approximate_presence_count || 52,
      target: 1000,
      guildName: data.guild ? data.guild.name : 'Marvcord',
      updatedAt: Date.now()
    });
  } catch (err) {
    // Graceful fallback to cached/initial counts
    return res.status(200).json({
      members: 539,
      online: 52,
      target: 1000,
      guildName: 'Marvcord',
      updatedAt: Date.now(),
      fallback: true
    });
  }
}
