import { getCollection } from "astro:content";
import type { FaqItem } from "./jsonld";

export async function faqsFor(group: string): Promise<FaqItem[]> {
  const all = await getCollection("faqs");
  return all
    .filter((faq) => faq.data.groups.includes(group))
    .sort((a, b) => a.data.order - b.data.order || a.data.question.localeCompare(b.data.question))
    .map((faq) => ({
      question: faq.data.question,
      answer: (faq.body ?? "").trim(),
    }));
}
