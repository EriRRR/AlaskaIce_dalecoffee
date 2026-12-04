import { PostItem } from '../data/menu';
import { ResilientImage } from './ResilientImage';

interface PostsSectionProps {
  posts: PostItem[];
}

export function PostsSection({ posts }: PostsSectionProps) {
  const publishedPosts = posts.filter((post) => post.published);
  if (publishedPosts.length === 0) return null;

  return (
    <section
      id="novedades"
      className="py-16 sm:py-24 bg-[var(--surface-subtle)] border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] tracking-tight text-balance max-w-xl">
            Novedades en la barra
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] max-w-sm leading-relaxed">
            Lanzamientos de temporada, promociones y eventos especiales publicados por nuestro equipo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-12">
          {publishedPosts.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col pt-6 border-t border-[var(--border-hairline)]"
            >
              {post.imageUrl && (
                <div className="aspect-[16/10] w-full mb-5 rounded-lg overflow-hidden bg-white shadow-[0_20px_38px_-16px_rgba(13,14,18,0.18)]">
                  <ResilientImage
                    src={post.imageUrl}
                    alt={post.title}
                    fallbackLabel={post.title}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-3 text-xs font-mono text-[var(--ink-muted)] mb-2">
                <span className="uppercase tracking-wider text-[var(--accent-cobalt)] font-sans font-semibold">
                  {post.tag}
                </span>
                <span className="tabular-nums">{post.publishedDate}</span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)] tracking-tight mb-2.5 text-balance">
                {post.title}
              </h3>

              <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
                {post.summary}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
