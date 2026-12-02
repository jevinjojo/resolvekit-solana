function publicationPlan(args, currentSlot, now) {
  const flags = new Map();
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (!['--slot','--cutoff','--preview','--confirm'].includes(key) || flags.has(key))
      throw new Error('Unknown or repeated argument: ' + key);
    if (key === '--slot' || key === '--cutoff') {
      const value = args[++i];
      if (!value || value.startsWith('--')) throw new Error('Missing value for ' + key);
      flags.set(key,value);
    } else flags.set(key,true);
  }
  const custom = flags.has('--slot');
  if (custom !== flags.has('--cutoff')) throw new Error('Supply both --slot and --cutoff.');
  if (flags.has('--confirm') && (!custom || flags.has('--preview')))
    throw new Error('--confirm requires a specific slot and cutoff without --preview.');
  const slot = custom ? Number(flags.get('--slot')) : currentSlot + 300;
  let deadline = now + 125;
  if (custom) {
    if (!/^\d+$/.test(flags.get('--slot')) || !Number.isSafeInteger(slot) || slot <= currentSlot)
      throw new Error('Target slot must be a future whole-number slot. Current finalized slot: ' + currentSlot);
    const cutoff = flags.get('--cutoff');
    const time = Date.parse(cutoff);
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(cutoff) || !Number.isFinite(time) ||
        new Date(time).toISOString().replace('.000Z','Z') !== cutoff)
      throw new Error('Use a valid UTC cutoff in YYYY-MM-DDTHH:mm:ssZ format.');
    deadline = time / 1000;
    if (deadline <= now) throw new Error('The cutoff has already passed. Choose a future UTC time.');
  }
  return {slot, deadline, preview:flags.has('--preview') || (custom && !flags.has('--confirm'))};
}
module.exports = {publicationPlan};
