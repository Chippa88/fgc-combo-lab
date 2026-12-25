/** Insert a space after a leading initial so `C.Viper` reads as `C. Viper`. */
export function formatCharacterDisplayName(name: string): string {
  return name.replace(/\b([A-Za-z])\.([A-Za-z])/g, '$1. $2').replace(/\s+/g, ' ').trim()
}

export function difficultyTierLabel(
  difficulty: string,
  tier?: string | null,
  role?: string | null,
): string {
  const rank = (tier ?? difficultyToTier(difficulty)).toUpperCase()
  const detail = role?.trim() || difficultyDetail(difficulty)
  return `${rank} · ${detail}`
}

function difficultyToTier(difficulty: string): string {
  if (difficulty === 'Beginner' || difficulty === 'Easy') return 'bronze'
  if (difficulty === 'Medium' || difficulty === 'BnB') return 'silver'
  if (difficulty === 'Hard') return 'gold'
  return 'master'
}

function difficultyDetail(difficulty: string): string {
  if (difficulty === 'Beginner') return 'Starter Confirm'
  if (difficulty === 'Easy') return 'Easy Confirm'
  if (difficulty === 'Medium') return 'Mid Confirm'
  if (difficulty === 'BnB') return 'Bread and Butter'
  if (difficulty === 'Hard') return 'Hard Confirm'
  return difficulty
}
