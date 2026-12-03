import { PostItem } from '../data/menu';
import { FadeInUp } from './FadeInUp';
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
      className="py-16 sm:py-24 bg-[var(--surface-card)] border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeInUp>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-[var(--accent-cobalt)] mb-2">
                Novedades y avisos
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] tracking-tight text-balance">
                Lo que pasa en la barra de Alaska Ice
              </h2>
            </div>
            <p className="text-sm text-[var(--ink-secondary)] max-w-sm leading-relaxed">
              Lanzamientos de temporada, promociones y eventos especiales publicados por nuestro equipo.
            </p>
          </div>
        </FadeInUp>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          {publishedPosts.map((post, index) => (
            <FadeInUp key={post.id} delay={index * 0.08}>
              <article className="group flex flex-col h-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
                {post.imageUrl && (
                  <div className="aspect-[16/10] w-full bg-[var(--surface-subtle)] overflow-hidden border-b border-[var(--border-hairline)]">
                    <ResilientImage
                      src={post.imageUrl}
                      alt={post.title}
                      fallbackLabel={post.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="p-6 sm:p-7 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] mb-2.5">
                    <span className="text-[var(--accent-cobalt)]">{post.tag}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{post.publishedDate}</span>
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)] tracking-tight mb-3 text-balance">
                    {post.title}
                  </h3>

                  <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed flex-1">
                    {post.summary}
                  </p>
                </div>
              </article>
            </FadeInUp>
          ))}
        </div>
      </div>
    </section>
  );
}
