import { Cpu, Brain, Database, Palette, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const programs = [
  {
    title: "Computer Science",
    icon: Cpu,
    desc: "Master the foundations of software engineering and scalable systems.",
    tags: ["AI", "Systems", "Mobile"],
  },
  {
    title: "Neural Engineering",
    icon: Brain,
    desc: "The intersection of neuroscience and computational modeling.",
    tags: ["Biotech", "BCI", "Research"],
  },
  {
    title: "Data Architecture",
    icon: Database,
    desc: "Design complex data systems for global enterprises.",
    tags: ["Big Data", "Cloud", "SQL"],
  },
  {
    title: "Digital Arts",
    icon: Palette,
    desc: "Bridge the gap between technology and creative expression.",
    tags: ["UI/UX", "3D", "VFX"],
  },
  {
    title: "Cyber Security",
    icon: ShieldCheck,
    desc: "Protect the digital frontier with advanced offensive/defensive tactics.",
    tags: ["Ethical Hacking", "Crypto"],
  },
];

const Programs = () => {
  const [selectedProgram, setSelectedProgram] = useState<typeof programs[0] | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleLearnMore = (program: typeof programs[0]) => {
    setSelectedProgram(program);
    setIsModalOpen(true);
  };

  return (
    <>
      <section id="programs" className="scroll-mt-24 py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
            <div className="space-y-4">
              <h2 className="text-[#3ecf8e] font-bold tracking-widest uppercase text-sm">
                Academic Programs
              </h2>
              <h3 className="text-4xl font-bold text-gray-900 dark:text-white">
                Find Your Domain
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 max-w-md">
              Our curriculum is designed in partnership with industry giants to
              ensure our graduates are day-one ready.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {programs.map((program, idx) => (
              <div
                key={idx}
                className="group relative bg-gray-50 dark:bg-[#1c1c1c] border border-gray-200 dark:border-gray-800 p-8 rounded-2xl hover:border-[#3ecf8e]/50 transition-all duration-300 shadow-sm hover:shadow-xl"
              >
                <div className="absolute top-0 right-0 p-4 opacity-10 dark:opacity-5 transition-opacity group-hover:opacity-20 dark:group-hover:opacity-10">
                  <program.icon
                    size={80}
                    className="text-gray-300 dark:text-white"
                  />
                </div>

                <div className="bg-white dark:bg-[#1c1c1c] w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm border border-gray-100 dark:border-gray-700">
                  <program.icon className="text-[#3ecf8e] w-7 h-7" />
                </div>

                <h4 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
                  {program.title}
                </h4>
                <p className="text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                  {program.desc}
                </p>

                <div className="flex flex-wrap gap-2 mb-6">
                  {program.tags.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-3 py-1 bg-white dark:bg-[#1c1c1c] border border-gray-200 dark:border-gray-800 rounded-full text-xs font-medium text-gray-500 dark:text-gray-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <Button
                  onClick={() => handleLearnMore(program)}
                  className="w-full bg-[#3ecf8e] hover:bg-[#34b27b] text-black font-bold"
                >
                  Learn More <Cpu className="ml-2 w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        {selectedProgram && (
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {(() => {
                const IconComponent = selectedProgram.icon;
                return <IconComponent className="text-[#3ecf8e] w-6 h-6" />;
              })()}
              {selectedProgram.title}
            </DialogTitle>
            <DialogDescription>
              {selectedProgram.desc}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Key Skills:</h4>
              <div className="flex flex-wrap gap-2">
                {selectedProgram.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-[#3ecf8e]/10 text-[#3ecf8e] rounded-full text-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Duration:</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">4 years (Full-time)</p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Career Opportunities:</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {selectedProgram.title === "Computer Science" && "Software Engineer, AI Developer, Tech Lead"}
                {selectedProgram.title === "Neural Engineering" && "Neuroscientist, AI Researcher, Biotech Engineer"}
                {selectedProgram.title === "Data Architecture" && "Data Engineer, Cloud Architect, Analytics Lead"}
                {selectedProgram.title === "Digital Arts" && "UX Designer, 3D Artist, Creative Technologist"}
                {selectedProgram.title === "Cyber Security" && "Security Analyst, Ethical Hacker, Cybersecurity Consultant"}
              </p>
            </div>
          </div>
        </DialogContent>
        )}
      </Dialog>
    </>
  );
};

export default Programs;
