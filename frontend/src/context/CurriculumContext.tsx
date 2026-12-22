import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type MatchedCurriculumSection = { topic: string; chapter: string; key_points: string[] };

export type CurriculumTree = {
  topics?: { topic: string; chapters?: { chapter: string; key_points: string[] }[] }[];
};

type CurriculumContextType = {
  curriculumTree: CurriculumTree | null;
  setCurriculumTree: (tree: CurriculumTree | null) => void;
};

const CurriculumContext = createContext<CurriculumContextType | null>(null);

export function CurriculumProvider({ children }: { children: ReactNode }) {
  const [curriculumTree, setCurriculumTree] = useState<CurriculumTree | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("curriculumTree");
      if (saved) {
        const parsed = JSON.parse(saved);
        setCurriculumTree(parsed);
      }
    } catch (err) {
      console.error("Failed to load curriculum from storage", err);
    }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (curriculumTree) {
      localStorage.setItem("curriculumTree", JSON.stringify(curriculumTree));
    }
  }, [curriculumTree]);

  return (
    <CurriculumContext.Provider value={{ curriculumTree, setCurriculumTree }}>
      {children}
    </CurriculumContext.Provider>
  );
}

export function useCurriculum() {
  const ctx = useContext(CurriculumContext);
  if (!ctx) throw new Error("useCurriculum must be used inside CurriculumProvider");
  return ctx;
}
