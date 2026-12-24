"use client";

import { useState } from "react";
import { BookHeart, Bookmark } from "lucide-react";
import StudentFreeResources from "@/components/dashboard/StudentFreeResources";
import StudentLikedBlogs from "@/components/dashboard/StudentLikedBlogs";
import styles from "./StudentMyCollection.module.css";

export default function StudentMyCollection() {
  const [tab, setTab] = useState<"blogs" | "resources">("blogs");
  return <section className={styles.collection} aria-label="My Collection">
    <header><span><Bookmark size={20} /></span><div><h2>My Collection</h2><p>Your favorite reflections and resources, gathered in one peaceful place.</p></div></header>
    <nav aria-label="My Collection tabs"><button type="button" aria-pressed={tab === "blogs"} onClick={() => setTab("blogs")}><BookHeart size={16} /> Liked Blogs</button><button type="button" aria-pressed={tab === "resources"} onClick={() => setTab("resources")}><Bookmark size={16} /> Liked Resources</button></nav>
    {tab === "blogs" ? <StudentLikedBlogs /> : <StudentFreeResources initialTab="liked" />}
  </section>;
}
