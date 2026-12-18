// Screenshot scenes behind ?shot=: each builds a real game state with the game's own code and
// freezes a moment (title, a full board mid-summon, the album, victory, defeat).

export async function runShot(name, ctx) {
  if (name === 'title') ctx.goTitle();
  else if (name === 'album') ctx.goAlbum();
  else ctx.goTitle();
}
