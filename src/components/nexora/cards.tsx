import { Link } from "@tanstack/react-router";
import {
  Heart,
  Star,
  ArrowUpRight,
  Code2,
  Layers,
  Aperture,
  BadgeCheck,
  Gamepad2,
  Download,
} from "lucide-react";
import { type Project, developers, formatCount } from "@/lib/catalog";
import { useDemo } from "./state";
export function ProjectLink({
  project,
  children,
  className,
}: {
  project: Project;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      to={
        project.type === "game"
          ? "/games/$slug"
          : project.type === "app"
            ? "/apps/$slug"
            : "/projects/$slug"
      }
      params={{ slug: project.id }}
      className={className ?? ""}
    >
      {children}
    </Link>
  );
}
export function AppIcon({ project }: { project: Project }) {
  return (
    <span className={`app-icon ${project.color}`}>
      {project.id === "codecraft" || project.id === "nexus-kit" ? (
        <Code2 />
      ) : project.id === "lumina" ? (
        <Aperture />
      ) : (
        <Layers />
      )}
    </span>
  );
}
export function ProjectCard({ project, rank }: { project: Project; rank?: number }) {
  const { favorites, toggleFavorite } = useDemo();
  return (
    <article className="project-card">
      {project.image ? (
        <div className="card-art">
          <ProjectLink project={project}>
            <img src={project.image} alt={`${project.title} artwork`} loading="lazy" />
          </ProjectLink>
          {rank && <span className="rank">#{rank}</span>}
          <span className="card-type">
            {project.type === "game" ? (
              <>
                <Gamepad2 size={11} /> Browser game
              </>
            ) : (
              project.category
            )}
          </span>
          <button
            aria-label={`${favorites.includes(project.id) ? "Unsave" : "Save"} ${project.title}`}
            className={`save-button ${favorites.includes(project.id) ? "saved" : ""}`}
            onClick={() => toggleFavorite(project.id)}
          >
            <Heart size={15} fill={favorites.includes(project.id) ? "currentColor" : "none"} />
          </button>
        </div>
      ) : (
        <div className="app-card-art">
          <AppIcon project={project} />
          <span className="tiny">{project.category}</span>
          <button
            className="save-button"
            aria-label={`${favorites.includes(project.id) ? "Unsave" : "Save"} ${project.title}`}
            onClick={() => toggleFavorite(project.id)}
          >
            <Heart size={15} fill={favorites.includes(project.id) ? "currentColor" : "none"} />
          </button>
        </div>
      )}
      <div className="card-info">
        <div>
          <ProjectLink project={project}>
            <h3>{project.title}</h3>
          </ProjectLink>
          {project.rating === null ? (
            <span className="tiny">No ratings</span>
          ) : (
            <span className="rating">
              <Star size={11} fill="currentColor" />
              {project.rating}
            </span>
          )}
        </div>
        <p>
          {project.developer}
          <BadgeCheck size={11} />
        </p>
        <div className="card-meta">
          <span>{project.category}</span>
          <span>
            {project.downloads === null
              ? "No download data"
              : `${formatCount(project.downloads)} ${project.type === "game" ? "plays" : "downloads"}`}
          </span>
        </div>
      </div>
    </article>
  );
}
export function DeveloperCard({ developer }: { developer: (typeof developers)[number] }) {
  const { follows, toggleFollow } = useDemo();
  return (
    <article className="developer-card">
      <span className={`developer-avatar ${developer.color}`}>{developer.initials}</span>
      <Link to="/developers/$username" params={{ username: developer.username }}>
        <h3>
          {developer.name}
          <BadgeCheck size={14} />
        </h3>
      </Link>
      <p>@{developer.username}</p>
      <div className="developer-stats">
        <span>
          <b>{developer.projects}</b> projects
        </span>
        <span>
          <b>{developer.followers}</b> followers
        </span>
      </div>
      <button
        className={`button outline small ${follows.includes(developer.name) ? "selected" : ""}`}
        onClick={() => toggleFollow(developer.name)}
      >
        {follows.includes(developer.name) ? "Following" : "+ Follow"}
      </button>
    </article>
  );
}
export function AppRow({ project }: { project: Project }) {
  return (
    <ProjectLink project={project} className="app-row">
      <AppIcon project={project} />
      <div>
        <h3>{project.title}</h3>
        <p>
          {project.category} <span>·</span> {project.developer}
        </p>
        {project.rating === null ? (
          <span className="tiny">No ratings yet</span>
        ) : (
          <span className="rating">
            <Star size={10} fill="currentColor" />
            {project.rating}
          </span>
        )}
        <span className="app-download">
          <Download size={10} />
          {formatCount(project.downloads)}
        </span>
      </div>
      <ArrowUpRight size={17} />
    </ProjectLink>
  );
}
