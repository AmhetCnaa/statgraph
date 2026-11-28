import type {
  GitHubAnalysisResult,
  GitHubDnaAxis,
  GitHubLanguageStat,
  GitHubRepoHighlight,
} from './types';

interface RawGitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

interface RawGitHubRepo {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  html_url: string;
}

function clamp(n: number): number {
  return Math.max(5, Math.min(100, Math.round(n)));
}

export async function analyzeGitHubUser(rawUsername: string): Promise<GitHubAnalysisResult> {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!username || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    throw new Error('Geçerli bir GitHub kullanıcı adı girin.');
  }

  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: { Accept: 'application/vnd.github+json' },
    }),
    fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      { headers: { Accept: 'application/vnd.github+json' } }
    ),
  ]);

  if (userRes.status === 404) {
    throw new Error('GitHub kullanıcısı bulunamadı.');
  }
  if (userRes.status === 403) {
    throw new Error('GitHub API saatlik hız sınırına ulaşıldı. Biraz sonra tekrar deneyin.');
  }
  if (!userRes.ok) {
    throw new Error(`GitHub API hatası (HTTP ${userRes.status}).`);
  }

  const user = (await userRes.json()) as RawGitHubUser;
  const repos = reposRes.ok ? ((await reposRes.json()) as RawGitHubRepo[]) : [];

  const ownRepos = repos.filter((r) => !r.fork);
  const totalStars = ownRepos.reduce((s, r) => s + r.stargazers_count, 0);
  const totalForks = ownRepos.reduce((s, r) => s + r.forks_count, 0);

  const langCounts = new Map<string, number>();
  for (const r of ownRepos) {
    if (!r.language) continue;
    langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
  }
  const totalWithLang = Array.from(langCounts.values()).reduce((s, c) => s + c, 0);
  const languages: GitHubLanguageStat[] = Array.from(langCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([language, count]) => ({
      language,
      count,
      percentage: totalWithLang > 0 ? Math.round((count / totalWithLang) * 1000) / 10 : 0,
    }));

  const topRepos: GitHubRepoHighlight[] = [...ownRepos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 5)
    .map((r) => ({
      name: r.name,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      forks: r.forks_count,
      url: r.html_url,
    }));

  const joinedYear = new Date(user.created_at).getFullYear();
  const accountAgeYears = Math.max(1, new Date().getFullYear() - joinedYear);

  const dna: GitHubDnaAxis[] = [
    {
      label: 'Açık Kaynak Etkisi',
      score: clamp(Math.log10(totalStars + 1) * 28),
      detail: `${totalStars} yıldız`,
    },
    {
      label: 'Üretkenlik',
      score: clamp(Math.min(100, user.public_repos * 2.4)),
      detail: `${user.public_repos} repo`,
    },
    {
      label: 'Dil Çeşitliliği',
      score: clamp(langCounts.size * 14),
      detail: `${langCounts.size} dil`,
    },
    {
      label: 'Topluluk',
      score: clamp(Math.log10(user.followers + 1) * 30),
      detail: `${user.followers} takipçi`,
    },
    {
      label: 'Kıdem',
      score: clamp(accountAgeYears * 11),
      detail: `${joinedYear}’den beri`,
    },
  ];

  return {
    username: user.login,
    displayName: user.name || user.login,
    avatar: user.avatar_url,
    bio: user.bio,
    joinedYear,
    accountAgeYears,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    totalStars,
    totalForks,
    languages,
    topRepos,
    dna,
  };
}
