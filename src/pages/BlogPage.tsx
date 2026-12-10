import { useState } from 'react';
import { BookOpen, Clock, X } from 'lucide-react';
import { BLOG_POSTS, BlogPost } from '../data/content';
import { Breadcrumb } from '../components/Breadcrumb';

export function BlogPage() {
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Blog' }]} />

      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
          Workshop Knowledge Base
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Automotive Guides, PPF &amp; Maintenance Advice
        </h1>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {BLOG_POSTS.map((post) => (
          <article
            key={post.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#070b12]"
          >
            <img src={post.image} alt={post.title} className="h-48 w-full object-cover" />
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-cyan-400">{post.category}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {post.readTime}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-lg font-bold text-white">{post.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{post.excerpt}</p>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(post)}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500 hover:text-slate-950 transition-colors cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
                <span>Read Full Article</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {activePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
          onClick={() => setActivePost(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-800 bg-[#070b12] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-cyan-400">
                  {activePost.category} • {activePost.date} • {activePost.readTime}
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">{activePost.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="rounded-lg border border-slate-800 p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={activePost.image}
              alt={activePost.title}
              className="mt-5 h-56 w-full rounded-2xl object-cover"
            />
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-300">
              {activePost.content.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
