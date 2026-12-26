import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Folder, Lock, Globe2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { type Project, type Developer } from "@/lib/catalog";
import { getPublicDevelopers, getPublicProjects } from "@/lib/nexora-api";
import { ProjectCard, DeveloperCard } from "./cards";
import { PageTitle, DemoNotice, Empty } from "./layout";
import { useDemo } from "./state";

export function LibraryPage({ mode = "library" }: { mode?: string }) {
  const state = useDemo();
  const [projects, setProjects] = useState<Project[]>([]);
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const title =
    mode === "favorites"
      ? "Your favorites"
      : mode === "following"
        ? "Creators you follow"
        : mode === "downloads"
          ? "Your downloads"
          : mode === "history"
            ? "Recently discovered"
            : "Your library";

  useEffect(() => {
    let active = true;
    Promise.all([getPublicProjects({ limit: 50 }), getPublicDevelopers()])
      .then(([projectItems, developerItems]) => {
        if (active) {
          setProjects(projectItems);
          setDevelopers(developerItems);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const savedProjects = projects.filter((project) => state.favorites.includes(project.id));
  const followedCreators = developers.filter((developer) => state.follows.includes(developer.name));

  return (
    <>
      <PageTitle
        title={title}
        description="Keep the public creations and creators you like close."
        action={
          <Link to="/collections" className="button outline">
            <Folder size={15} />
            My collections
          </Link>
        }
      />
      <DemoNotice />
      {mode === "following" ? (
        status === "loading" ? (
          <Empty title="Loading creators" description="Reading public creators from Cloudflare." />
        ) : status === "error" ? (
          <Empty
            title="Creators unavailable"
            description="The creator directory could not be reached."
          />
        ) : followedCreators.length ? (
          <div className="developer-grid">
            {followedCreators.map((developer) => (
              <DeveloperCard key={developer.username} developer={developer} />
            ))}
          </div>
        ) : (
          <Empty
            title="Find your people"
            description="Follow a creator with published work to see them here."
          >
            <Link to="/developers" className="button">
              Discover creators
            </Link>
          </Empty>
        )
      ) : mode === "downloads" ? (
        <Empty
          title="No downloads yet"
          description="Real downloads will appear here after verified releases and safe file storage are enabled."
        />
      ) : mode === "history" ? (
        <Empty
          title="Browsing history is off"
          description="NEXORA does not track your browsing history in this version."
        />
      ) : status === "loading" ? (
        <Empty
          title="Loading your library"
          description="Reading public project details for your saved items."
        />
      ) : status === "error" ? (
        <Empty
          title="Library unavailable"
          description="The public project catalogue could not be reached."
        />
      ) : savedProjects.length ? (
        <div className="project-grid">
          {savedProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <Empty
          title="Make room for your next favorite"
          description="Tap the heart on any published project to save it in this browser."
        >
          <Link to="/explore" className="button">
            Explore NEXORA
          </Link>
        </Empty>
      )}
    </>
  );
}

export function CollectionsPage() {
  const state = useDemo();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [modal, setModal] = useState("");
  const [name, setName] = useState("");
  const [isPublic, setPublic] = useState(false);
  const [selected, setSelected] = useState("");
  const collection = state.collections.find((item) => item.id === selected);

  useEffect(() => {
    let active = true;
    getPublicProjects({ limit: 50 })
      .then((items) => {
        if (active) {
          setProjects(items);
          setLoadState("ready");
        }
      })
      .catch(() => {
        if (active) setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedProjects = collection
    ? projects.filter((project) => collection.items.includes(project.id))
    : [];

  return (
    <>
      <PageTitle
        title="Your collections"
        description="Organize your discoveries into something uniquely yours."
        action={
          <button
            className="button"
            onClick={() => {
              setName("");
              setPublic(false);
              setModal("create");
            }}
          >
            <Plus size={16} />
            New collection
          </button>
        }
      />
      <DemoNotice />
      {collection ? (
        <>
          <button className="button outline small" onClick={() => setSelected("")}>
            ← All collections
          </button>
          <h2 className="subheading">{collection.name}</h2>
          {loadState === "loading" ? (
            <Empty title="Loading saved projects" description="Reading the public catalogue." />
          ) : selectedProjects.length ? (
            <div className="project-grid">
              {selectedProjects.map((project) => (
                <div key={project.id}>
                  <ProjectCard project={project} />
                  <button
                    className="report-link"
                    onClick={() =>
                      state.setCollections((previous) =>
                        previous.map((item) =>
                          item.id === collection.id
                            ? { ...item, items: item.items.filter((id) => id !== project.id) }
                            : item,
                        ),
                      )
                    }
                  >
                    Remove from collection
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No available projects in this collection"
              description={
                loadState === "error"
                  ? "The public catalogue could not be reached."
                  : "Add a published project from its detail page. Unpublished projects do not appear here."
              }
            />
          )}
        </>
      ) : state.collections.length ? (
        <div className="collection-grid">
          {state.collections.map((item) => (
            <article className="collection-card" key={item.id}>
              <button className="collection-cover" onClick={() => setSelected(item.id)}>
                <Folder size={42} />
                <span>{item.items.length} creations</span>
              </button>
              <div>
                <button className="collection-name" onClick={() => setSelected(item.id)}>
                  {item.name}
                </button>
                <span>
                  {item.public ? <Globe2 size={12} /> : <Lock size={12} />}{" "}
                  {item.public ? "Public preview" : "Private"}
                </span>
                <div className="collection-actions">
                  <button
                    className="icon-button"
                    aria-label={`Rename ${item.name}`}
                    onClick={() => {
                      setName(item.name);
                      setPublic(item.public);
                      setSelected(item.id);
                      setModal("edit");
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => {
                      setSelected(item.id);
                      setModal("delete");
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="No collections yet"
          description="Create a collection to group published projects saved in this browser."
        />
      )}

      <Dialog
        open={!!modal}
        onOpenChange={(open) => {
          if (!open) {
            setModal("");
            setSelected("");
          }
        }}
      >
        <DialogContent>
          <DialogTitle>
            {modal === "delete"
              ? "Delete collection?"
              : modal === "edit"
                ? "Edit collection"
                : "Create a collection"}
          </DialogTitle>
          <DialogDescription>
            Collections are stored in this browser only. Public visibility is preview metadata, not
            remote sharing.
          </DialogDescription>
          {modal === "delete" ? (
            <button
              className="button danger"
              onClick={() => {
                state.setCollections((previous) => previous.filter((item) => item.id !== selected));
                setSelected("");
                setModal("");
              }}
            >
              Confirm deletion
            </button>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (modal === "edit") {
                  state.setCollections((previous) =>
                    previous.map((item) =>
                      item.id === selected
                        ? { ...item, name: name.trim(), public: isPublic }
                        : item,
                    ),
                  );
                } else {
                  state.setCollections((previous) => [
                    ...previous,
                    { id: crypto.randomUUID(), name: name.trim(), items: [], public: isPublic },
                  ]);
                }
                setModal("");
                setSelected("");
                toast.success("Collection saved in this browser.");
              }}
            >
              <label>
                Collection name
                <input
                  required
                  aria-label="Collection name"
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(event) => setPublic(event.target.checked)}
                />
                Public preview
              </label>
              <button className="button">Save collection</button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
