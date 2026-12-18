import type { Metadata } from "next";
import { getAllCategories, getPublishedCourses } from "@/lib/course-utils";
import Breadcrumb from "@/components/common/Breadcrumb";
import CoursesClient from "./CoursesClient";

export const metadata: Metadata = {
  title: "Online Meditation & Manifestation Courses",
  description:
    "Explore self-paced online meditation courses, manifestation programs, breathwork, and personal growth classes priced in USD for US learners.",
  keywords: [
    "Online Meditation Courses",
    "Manifestation Courses Online",
    "Law of Attraction Course",
    "Guided Meditation Classes",
    "Mindfulness Courses",
    "Abundance Mindset Course",
    "Personal Growth Programs",
    "Online Spiritual Wellness Courses",
  ],
};

export default function CoursesPage() {
  return (
    <>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Courses" }]} />
      <CoursesClient categories={getAllCategories()} courses={getPublishedCourses()} />
    </>
  );
}