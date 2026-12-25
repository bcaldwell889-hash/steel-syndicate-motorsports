export const VIDEO_CATEGORIES = [
    ['rallycross','Rallycross'],
    ['stage-rally','Stage Rally'],
    ['testing','Testing'],
    ['behind-scenes','Behind the Scenes'],
    ['build','Build Progress'],
    ['other','Other']
];

export function youtubeId(value) {
    const url = new URL(value.trim());
    if (!['https:','http:'].includes(url.protocol))
        throw new Error('Enter a YouTube URL.');

    const host = url.hostname.toLowerCase();
    let id;
    if (host === 'youtu.be') {
        id = url.pathname.split('/')[1];
    } else if (['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)) {
        const [,kind,part] = url.pathname.split('/');
        id = kind === 'watch' ? url.searchParams.get('v') :
            ['shorts','embed','live'].includes(kind) ? part : null;
    }

    if (!/^[A-Za-z0-9_-]{11}$/.test(id || ''))
        throw new Error('Enter a valid YouTube video or Shorts URL.');
    return id;
}

export const thumbnail = id =>
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;