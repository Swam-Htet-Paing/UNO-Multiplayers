<select
  value={maxPlayers}
  onChange={(e) => setMaxPlayers(e.target.value)}
  className="w-full bg-slate-800 border border-slate-700 text-white p-2 rounded-xl"
>
  <option value="4">4 Players</option>
  <option value="8">8 Players</option>
  <option value="16">16 Players</option>
  <option value="999">Unlimited (Unlimited Deck)</option>
</select>