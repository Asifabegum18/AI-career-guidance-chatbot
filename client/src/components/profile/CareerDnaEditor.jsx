import React, { useState, useEffect } from 'react';
import { Input, Select } from '../common/Input';
import { Button } from '../common/Button';
import {
  CAREER_PERSONAS,
  LEARNING_SOURCE_OPTIONS,
  getPersonaMeta,
  resolveCanonicalStage,
  validateCareerDnaByStage,
} from '../../utils/careerPersonas';
import {
  BookOpen,
  Briefcase,
  Code2,
  FolderGit2,
  Target,
  Sliders,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Repeat,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const DOMAIN_META = [
  { key: 'programmingLanguages', label: 'Programming Languages', placeholder: 'e.g. Python, JavaScript, Java' },
  { key: 'frameworks', label: 'Frameworks & Libraries', placeholder: 'e.g. React, FastAPI, Node.js' },
  { key: 'databases', label: 'Databases & Storage', placeholder: 'e.g. PostgreSQL, MongoDB, SQL' },
  { key: 'dataStructuresAndAlgorithms', label: 'Data Structures & Algorithms', placeholder: 'e.g. Graphs & Trees, Dynamic Programming' },
  { key: 'aiAndMachineLearning', label: 'AI & Machine Learning', placeholder: 'e.g. PyTorch, Scikit-learn, LLMs' },
  { key: 'cloudAndDevOps', label: 'Cloud & DevOps', placeholder: 'e.g. AWS, Docker, CI/CD' },
  { key: 'softwareEngineering', label: 'Software Engineering', placeholder: 'e.g. REST APIs, System Design, Unit Testing' },
  { key: 'toolsAndPlatforms', label: 'Tools & Platforms', placeholder: 'e.g. Git, Power BI, Linux' },
];

const PROFICIENCY_LABELS = {
  0: '0 - Awareness',
  1: '1 - Foundational',
  2: '2 - Guided',
  3: '3 - Independent',
  4: '4 - Complex',
  5: '5 - Production',
};

const INTEREST_OPTIONS = [
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science & Analytics',
  'Backend Systems',
  'Full Stack Web',
  'Cloud & DevOps',
  'MLOps & Infrastructure',
  'Product Engineering',
  'Cybersecurity',
];

const ROLE_OPTIONS = [
  'AI Engineer',
  'Applied AI Engineer',
  'Machine Learning Engineer',
  'Data Scientist',
  'Data Analyst',
  'Data Engineer',
  'Software Engineer',
  'Backend Developer',
  'Full Stack Developer',
  'Cloud Engineer',
  'MLOps Engineer',
  'Business Intelligence Analyst',
];

const buildEmptyCapabilities = () =>
  DOMAIN_META.reduce((acc, d) => {
    acc[d.key] = [];
    return acc;
  }, {});

const parseCsv = (str) =>
  String(str || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const hydrateState = (initialProfile, overrideStage = null) => {
  const canonicalStage = overrideStage
    ? resolveCanonicalStage(overrideStage, initialProfile?.experienceLevel)
    : resolveCanonicalStage(initialProfile?.careerStage, initialProfile?.experienceLevel);
  const persona = getPersonaMeta(canonicalStage);

  return {
    education: {
      degree: initialProfile?.education?.degree || '',
      department: initialProfile?.education?.department || initialProfile?.education?.specialization || '',
      specialization: initialProfile?.education?.specialization || initialProfile?.education?.department || '',
      college: initialProfile?.education?.college || '',
      graduationYear: initialProfile?.education?.graduationYear ?? (persona.requiresEducation ? new Date().getFullYear() + 1 : ''),
      academicPerformance: {
        scale: initialProfile?.education?.academicPerformance?.scale || 'Not Disclosed',
        value: initialProfile?.education?.academicPerformance?.value ?? '',
        honors: initialProfile?.education?.academicPerformance?.honors || '',
      },
    },
    careerStage: canonicalStage,
    professionalContext: {
      currentRole: initialProfile?.professionalContext?.currentRole || '',
      yearsOfExperience: initialProfile?.professionalContext?.yearsOfExperience ?? 0,
      currentCompany: initialProfile?.professionalContext?.currentCompany || '',
      currentIndustry: initialProfile?.professionalContext?.currentIndustry || '',
      notableAchievements: initialProfile?.professionalContext?.notableAchievements || [],
    },
    transitionContext: {
      previousProfession: initialProfile?.transitionContext?.previousProfession || '',
      previousIndustry: initialProfile?.transitionContext?.previousIndustry || '',
      yearsInPreviousField: initialProfile?.transitionContext?.yearsInPreviousField ?? 0,
      targetIndustry: initialProfile?.transitionContext?.targetIndustry || '',
      transferableSkills: initialProfile?.transitionContext?.transferableSkills || [],
      transitionReason: initialProfile?.transitionContext?.transitionReason || '',
    },
    learningHistory: {
      selfTaughtFocus: initialProfile?.learningHistory?.selfTaughtFocus || '',
      learningSources: initialProfile?.learningHistory?.learningSources || [],
      completedCoursesOrTracks: initialProfile?.learningHistory?.completedCoursesOrTracks || [],
      learningDurationMonths: initialProfile?.learningHistory?.learningDurationMonths ?? '',
    },
    certifications: initialProfile?.certifications || [],
    internships: initialProfile?.internships || [],
    workExperience: initialProfile?.workExperience || [],
    technicalCapabilities: initialProfile?.technicalCapabilities
      ? { ...buildEmptyCapabilities(), ...initialProfile.technicalCapabilities }
      : buildEmptyCapabilities(),
    projects: initialProfile?.projects || [],
    githubProfile: {
      username: initialProfile?.githubProfile?.username || '',
      url: initialProfile?.githubProfile?.url || '',
      publicReposCount: initialProfile?.githubProfile?.publicReposCount ?? '',
      highlightedRepos: initialProfile?.githubProfile?.highlightedRepos || [],
    },
    portfolioLinks: initialProfile?.portfolioLinks || [],
    practicalAchievements: initialProfile?.practicalAchievements || [],
    careerGoal: initialProfile?.careerGoal || 'AI Engineer',
    experienceLevel: initialProfile?.experienceLevel || persona.defaultExperienceLevel,
    weeklyLearningTime: initialProfile?.weeklyLearningTime || 8,
    careerPreferences: {
      preferredRoles: initialProfile?.careerPreferences?.preferredRoles || [],
      industries: initialProfile?.careerPreferences?.industries || [],
      preferredLocations: initialProfile?.careerPreferences?.preferredLocations || [],
      workMode: initialProfile?.careerPreferences?.workMode || 'Flexible',
      salaryExpectation: {
        currency: initialProfile?.careerPreferences?.salaryExpectation?.currency || 'USD',
        minAnnual: initialProfile?.careerPreferences?.salaryExpectation?.minAnnual ?? '',
        maxAnnual: initialProfile?.careerPreferences?.salaryExpectation?.maxAnnual ?? '',
        flexibility: initialProfile?.careerPreferences?.salaryExpectation?.flexibility || 'Open',
      },
      shortTermGoal: initialProfile?.careerPreferences?.shortTermGoal || '',
      longTermGoal: initialProfile?.careerPreferences?.longTermGoal || '',
    },
    interests: initialProfile?.interests || [],
    workPreferences: {
      problemSolvingStyle: initialProfile?.workPreferences?.problemSolvingStyle || 'Balanced',
      researchVsProduct: initialProfile?.workPreferences?.researchVsProduct ?? 3,
      individualVsCollaborative: initialProfile?.workPreferences?.individualVsCollaborative ?? 3,
      analyticalVsCreative: initialProfile?.workPreferences?.analyticalVsCreative ?? 3,
      preferredEnvironments: initialProfile?.workPreferences?.preferredEnvironments || [],
    },
  };
};

const STEPS = [
  { id: 'background', label: 'Background', icon: BookOpen },
  { id: 'technical', label: 'Capabilities', icon: Code2 },
  { id: 'evidence', label: 'Evidence', icon: FolderGit2 },
  { id: 'preferences', label: 'Preferences', icon: Target },
  { id: 'workStyle', label: 'Work Style', icon: Sliders },
];

export const CareerDnaEditor = ({
  initialProfile = null,
  mode = 'editor',
  selectedStage = null,
  onChangeStageRequest = null,
  activeSection: controlledSection = null,
  onSectionChange = null,
  onSubmit,
  saving = false,
  submitLabel,
}) => {
  const [form, setForm] = useState(() => hydrateState(initialProfile, selectedStage));
  const [internalSection, setInternalSection] = useState('background');
  const [formErrors, setFormErrors] = useState([]);
  const [showOptionalEdu, setShowOptionalEdu] = useState(
    () => Boolean(initialProfile?.education?.degree || initialProfile?.education?.college)
  );
  const [skillDrafts, setSkillDrafts] = useState({});
  const [newAchievement, setNewAchievement] = useState('');
  const [newTransferableSkill, setNewTransferableSkill] = useState('');
  const [newCourse, setNewCourse] = useState('');
  const [newProject, setNewProject] = useState({
    title: '',
    problemSolved: '',
    complexity: 'Intermediate',
    technologiesText: '',
    githubUrl: '',
    outcomesText: '',
    tested: false,
    deployed: false,
  });
  const [newExperience, setNewExperience] = useState({
    role: '',
    organization: '',
    durationMonths: 6,
    technologiesText: '',
    achievementsText: '',
  });
  const [newCert, setNewCert] = useState({ name: '', issuer: '', year: new Date().getFullYear() });

  useEffect(() => {
    if (initialProfile) {
      setForm(hydrateState(initialProfile, selectedStage));
      if (initialProfile.education?.degree || initialProfile.education?.college) {
        setShowOptionalEdu(true);
      }
    }
  }, [initialProfile, selectedStage]);

  const handleStageSwitch = (nextStageRaw) => {
    const nextStage = resolveCanonicalStage(nextStageRaw);
    const meta = getPersonaMeta(nextStage);
    setFormErrors([]);
    setForm((prev) => ({
      ...prev,
      careerStage: nextStage,
      experienceLevel: prev.experienceLevel && ['Experienced', 'Career Switcher', 'Fresher', 'Student'].includes(prev.experienceLevel)
        ? meta.defaultExperienceLevel
        : (prev.experienceLevel || meta.defaultExperienceLevel),
      education: {
        ...prev.education,
        graduationYear: prev.education.graduationYear || (meta.requiresEducation ? new Date().getFullYear() + 1 : ''),
      },
    }));
  };

  const currentPersona = getPersonaMeta(form.careerStage);
  const isCollegeOrFresher = form.careerStage === 'College Student' || form.careerStage === 'Recent Graduate / Fresher';
  const isWorkingPro = form.careerStage === 'Working Professional';
  const isSwitcher = form.careerStage === 'Career Switcher';
  const isSelfTaught = form.careerStage === 'Self-Taught / Independent Learner';

  const currentSection = controlledSection || internalSection;
  const setCurrentSection = (sec) => {
    if (onSectionChange) onSectionChange(sec);
    setInternalSection(sec);
  };

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentSection);

  const handleAddSkill = (domainKey) => {
    const draft = skillDrafts[domainKey] || { name: '', level: 2 };
    const name = (draft.name || '').trim();
    if (!name) return;

    const existing = form.technicalCapabilities[domainKey] || [];
    if (existing.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;

    setForm((prev) => ({
      ...prev,
      technicalCapabilities: {
        ...prev.technicalCapabilities,
        [domainKey]: [
          ...existing,
          {
            name,
            canonicalKey: name.toLowerCase(),
            selfReportedLevel: Number(draft.level ?? 2),
            verifiedLevel: null,
            evidenceStatus: 'self_reported_only',
            confidence: 'low',
          },
        ],
      },
    }));
    setSkillDrafts((prev) => ({ ...prev, [domainKey]: { name: '', level: 2 } }));
  };

  const handleUpdateSkillLevel = (domainKey, idx, level) => {
    setForm((prev) => {
      const updated = [...(prev.technicalCapabilities[domainKey] || [])];
      updated[idx] = { ...updated[idx], selfReportedLevel: Number(level) };
      return {
        ...prev,
        technicalCapabilities: { ...prev.technicalCapabilities, [domainKey]: updated },
      };
    });
  };

  const handleRemoveSkill = (domainKey, idx) => {
    setForm((prev) => ({
      ...prev,
      technicalCapabilities: {
        ...prev.technicalCapabilities,
        [domainKey]: (prev.technicalCapabilities[domainKey] || []).filter((_, i) => i !== idx),
      },
    }));
  };

  const handleAddProject = () => {
    if (!newProject.title.trim()) return;
    setForm((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          title: newProject.title.trim(),
          problemSolved: newProject.problemSolved.trim(),
          description: newProject.problemSolved.trim(),
          complexity: newProject.complexity,
          technologies: parseCsv(newProject.technologiesText),
          githubUrl: newProject.githubUrl.trim(),
          outcomes: newProject.outcomesText.trim() ? [newProject.outcomesText.trim()] : [],
          tested: newProject.tested,
          deployed: newProject.deployed,
        },
      ],
    }));
    setNewProject({
      title: '',
      problemSolved: '',
      complexity: 'Intermediate',
      technologiesText: '',
      githubUrl: '',
      outcomesText: '',
      tested: false,
      deployed: false,
    });
  };

  const handleAddExperience = () => {
    if (!newExperience.role.trim()) return;
    const entry = {
      role: newExperience.role.trim(),
      organization: newExperience.organization.trim(),
      durationMonths: Number(newExperience.durationMonths) || 0,
      technologies: parseCsv(newExperience.technologiesText),
      achievements: newExperience.achievementsText.trim() ? [newExperience.achievementsText.trim()] : [],
    };
    const targetField = isCollegeOrFresher ? 'internships' : 'workExperience';
    setForm((prev) => ({
      ...prev,
      [targetField]: [...(prev[targetField] || []), entry],
    }));
    setNewExperience({
      role: '',
      organization: '',
      durationMonths: isCollegeOrFresher ? 3 : 12,
      technologiesText: '',
      achievementsText: '',
    });
  };

  const handleAddCert = () => {
    if (!newCert.name.trim()) return;
    setForm((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        { name: newCert.name.trim(), issuer: newCert.issuer.trim(), year: Number(newCert.year) || undefined },
      ],
    }));
    setNewCert({ name: '', issuer: '', year: new Date().getFullYear() });
  };

  const toggleArrayValue = (list, value) =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const gradYearNum = form.education.graduationYear === '' || form.education.graduationYear === null
      ? null
      : Number(form.education.graduationYear);

    const payload = {
      ...form,
      education: {
        ...form.education,
        degree: form.education.degree?.trim() || '',
        department: (form.education.department || form.education.specialization || '').trim(),
        specialization: (form.education.specialization || form.education.department || '').trim(),
        college: form.education.college?.trim() || '',
        graduationYear: Number.isFinite(gradYearNum) && gradYearNum > 1900 ? gradYearNum : null,
        academicPerformance: {
          scale: form.education.academicPerformance.scale,
          value: form.education.academicPerformance.value === '' ? null : Number(form.education.academicPerformance.value),
          honors: form.education.academicPerformance.honors,
        },
      },
      professionalContext: {
        ...form.professionalContext,
        yearsOfExperience: Number(form.professionalContext.yearsOfExperience) || 0,
      },
      transitionContext: {
        ...form.transitionContext,
        yearsInPreviousField: Number(form.transitionContext.yearsInPreviousField) || 0,
      },
      learningHistory: {
        ...form.learningHistory,
        learningDurationMonths: form.learningHistory.learningDurationMonths === '' || form.learningHistory.learningDurationMonths === null
          ? null
          : Number(form.learningHistory.learningDurationMonths),
      },
      githubProfile: {
        ...form.githubProfile,
        publicReposCount: form.githubProfile.publicReposCount === '' ? null : Number(form.githubProfile.publicReposCount),
      },
      weeklyLearningTime: Number(form.weeklyLearningTime),
      careerPreferences: {
        ...form.careerPreferences,
        preferredRoles: form.careerPreferences.preferredRoles.length > 0
          ? form.careerPreferences.preferredRoles
          : [form.careerGoal],
        salaryExpectation: {
          ...form.careerPreferences.salaryExpectation,
          minAnnual: form.careerPreferences.salaryExpectation.minAnnual === '' ? null : Number(form.careerPreferences.salaryExpectation.minAnnual),
          maxAnnual: form.careerPreferences.salaryExpectation.maxAnnual === '' ? null : Number(form.careerPreferences.salaryExpectation.maxAnnual),
        },
      },
    };

    const validation = validateCareerDnaByStage(payload);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      setCurrentSection('background');
      return;
    }

    setFormErrors([]);
    onSubmit(payload);
  };

  const experienceFieldKey = isCollegeOrFresher ? 'internships' : 'workExperience';
  const displayedExperiences = form[experienceFieldKey] || [];
  const otherFieldKey = isCollegeOrFresher ? 'workExperience' : 'internships';
  const preservedOtherExperiences = form[otherFieldKey] || [];

  const renderEducationFields = (requiredAcademic) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Input
        label={requiredAcademic ? 'Degree *' : 'Degree (Optional)'}
        id="dna-degree"
        value={form.education.degree}
        onChange={(e) => setForm({ ...form, education: { ...form.education, degree: e.target.value } })}
        placeholder="e.g. B.Tech, B.Sc, M.S., High School"
      />
      <Input
        label={requiredAcademic && form.careerStage === 'College Student' ? 'Specialization / Department *' : 'Specialization / Department'}
        id="dna-dept"
        value={form.education.department}
        onChange={(e) => setForm({
          ...form,
          education: { ...form.education, department: e.target.value, specialization: e.target.value },
        })}
        placeholder="e.g. Computer Science, Mathematics, Commerce"
      />
      <Input
        label={requiredAcademic ? 'College / University *' : 'College / University (Optional)'}
        id="dna-college"
        value={form.education.college}
        onChange={(e) => setForm({ ...form, education: { ...form.education, college: e.target.value } })}
        placeholder="e.g. State University"
      />
      <Input
        label={requiredAcademic
          ? (form.careerStage === 'College Student' ? 'Expected Graduation Year *' : 'Graduation Year *')
          : 'Graduation Year (Optional)'}
        id="dna-grad-year"
        type="number"
        value={form.education.graduationYear}
        onChange={(e) => setForm({ ...form, education: { ...form.education, graduationYear: e.target.value } })}
        placeholder="e.g. 2026"
      />
      <Select
        label="Academic Performance Scale"
        id="dna-gpa-scale"
        value={form.education.academicPerformance.scale}
        onChange={(e) => setForm({
          ...form,
          education: {
            ...form.education,
            academicPerformance: { ...form.education.academicPerformance, scale: e.target.value },
          },
        })}
        options={[
          { label: 'Not Disclosed', value: 'Not Disclosed' },
          { label: 'CGPA (Out of 10)', value: 'CGPA_10' },
          { label: 'GPA (Out of 4)', value: 'GPA_4' },
          { label: 'Percentage (%)', value: 'Percentage' },
        ]}
      />
      {form.education.academicPerformance.scale !== 'Not Disclosed' && (
        <Input
          label="Score / GPA"
          id="dna-gpa-value"
          type="number"
          step="0.01"
          value={form.education.academicPerformance.value}
          onChange={(e) => setForm({
            ...form,
            education: {
              ...form.education,
              academicPerformance: { ...form.education.academicPerformance, value: e.target.value },
            },
          })}
          placeholder="e.g. 8.5 or 3.7"
        />
      )}
    </div>
  );

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
      {formErrors.length > 0 && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-300 space-y-1"
        >
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Complete required fields for {currentPersona.title}:</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {formErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-100 dark:border-zinc-800 pb-4">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isCurrent = currentSection === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setCurrentSection(step.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                isCurrent
                  ? 'bg-[#E8E8FD] text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{mode === 'onboarding' ? `${idx + 1}. ${step.label}` : step.label}</span>
            </button>
          );
        })}
      </div>

      {/* Section 1: Stage-Adaptive Background */}
      {currentSection === 'background' && (
        <div className="space-y-6">
          {/* Active Career Stage Banner / Switcher */}
          <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Active Persona: {currentPersona.badge}
              </div>
              <div className="text-sm font-bold text-gray-900 dark:text-zinc-100">{currentPersona.title}</div>
              <p className="text-xs text-gray-600 dark:text-zinc-400">{currentPersona.subtitle}</p>
            </div>

            {mode === 'onboarding' && onChangeStageRequest ? (
              <Button
                type="button"
                variant="secondary"
                onClick={onChangeStageRequest}
                className="text-xs shrink-0"
              >
                Change Career Stage
              </Button>
            ) : (
              <div className="w-full sm:w-64 shrink-0">
                <Select
                  label="Career Stage"
                  id="dna-career-stage"
                  value={form.careerStage}
                  onChange={(e) => handleStageSwitch(e.target.value)}
                  options={CAREER_PERSONAS.map((p) => ({ label: p.title, value: p.id }))}
                />
              </div>
            )}
          </div>

          {/* 1A: College Student / Recent Graduate Education Block */}
          {isCollegeOrFresher && renderEducationFields(true)}

          {/* 1B: Working Professional Block */}
          {isWorkingPro && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-zinc-300">
                <Briefcase className="w-4 h-4 text-indigo-500" />
                <span>Current Role & Professional Context</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Current Role / Title *"
                  id="dna-current-role"
                  value={form.professionalContext.currentRole}
                  onChange={(e) => setForm({
                    ...form,
                    professionalContext: { ...form.professionalContext, currentRole: e.target.value },
                  })}
                  placeholder="e.g. Junior Software Engineer, QA Analyst, Operations Lead"
                />
                <Input
                  label="Total Years of Experience"
                  id="dna-years-exp"
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  value={form.professionalContext.yearsOfExperience}
                  onChange={(e) => setForm({
                    ...form,
                    professionalContext: { ...form.professionalContext, yearsOfExperience: e.target.value },
                  })}
                  placeholder="e.g. 2.5"
                />
                <Input
                  label="Current Organization (Optional)"
                  id="dna-current-company"
                  value={form.professionalContext.currentCompany}
                  onChange={(e) => setForm({
                    ...form,
                    professionalContext: { ...form.professionalContext, currentCompany: e.target.value },
                  })}
                  placeholder="e.g. Acme Tech"
                />
                <Input
                  label="Industry / Domain"
                  id="dna-industry-domain"
                  value={form.professionalContext.currentIndustry}
                  onChange={(e) => setForm({
                    ...form,
                    professionalContext: { ...form.professionalContext, currentIndustry: e.target.value },
                  })}
                  placeholder="e.g. FinTech, Enterprise SaaS, E-commerce"
                />
              </div>

              {/* Key Achievements */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-600 dark:text-zinc-300 block">
                  Key Professional Achievements ({form.professionalContext.notableAchievements.length})
                </label>
                {form.professionalContext.notableAchievements.map((ach, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
                    <span className="text-gray-800 dark:text-zinc-200">{ach}</span>
                    <button
                      type="button"
                      aria-label="Remove achievement"
                      onClick={() => setForm({
                        ...form,
                        professionalContext: {
                          ...form.professionalContext,
                          notableAchievements: form.professionalContext.notableAchievements.filter((_, idx) => idx !== i),
                        },
                      })}
                      className="text-gray-400 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input
                    id="dna-new-achievement"
                    placeholder="e.g. Reduced API p95 latency by 35% across checkout services"
                    value={newAchievement}
                    onChange={(e) => setNewAchievement(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (!newAchievement.trim()) return;
                      setForm({
                        ...form,
                        professionalContext: {
                          ...form.professionalContext,
                          notableAchievements: [...form.professionalContext.notableAchievements, newAchievement.trim()],
                        },
                      });
                      setNewAchievement('');
                    }}
                    className="shrink-0 text-xs"
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* 1C: Career Switcher Block */}
          {isSwitcher && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-zinc-300">
                <Repeat className="w-4 h-4 text-indigo-500" />
                <span>Career Transition Background</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Previous Profession / Role *"
                  id="dna-prev-profession"
                  value={form.transitionContext.previousProfession}
                  onChange={(e) => setForm({
                    ...form,
                    transitionContext: { ...form.transitionContext, previousProfession: e.target.value },
                  })}
                  placeholder="e.g. Mechanical Engineer, Financial Analyst, Educator"
                />
                <Input
                  label="Previous Industry"
                  id="dna-prev-industry"
                  value={form.transitionContext.previousIndustry}
                  onChange={(e) => setForm({
                    ...form,
                    transitionContext: { ...form.transitionContext, previousIndustry: e.target.value },
                  })}
                  placeholder="e.g. Manufacturing, Banking, Education"
                />
                <Input
                  label="Years in Previous Domain"
                  id="dna-prev-years"
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  value={form.transitionContext.yearsInPreviousField}
                  onChange={(e) => setForm({
                    ...form,
                    transitionContext: { ...form.transitionContext, yearsInPreviousField: e.target.value },
                  })}
                />
                <Input
                  label="Target Technology Industry / Domain"
                  id="dna-target-industry"
                  value={form.transitionContext.targetIndustry}
                  onChange={(e) => setForm({
                    ...form,
                    transitionContext: { ...form.transitionContext, targetIndustry: e.target.value },
                  })}
                  placeholder="e.g. AI Engineering, Cloud SaaS, HealthTech"
                />
              </div>
              <Input
                label="Transition Goal & Motivation"
                id="dna-transition-reason"
                value={form.transitionContext.transitionReason}
                onChange={(e) => setForm({
                  ...form,
                  transitionContext: { ...form.transitionContext, transitionReason: e.target.value },
                })}
                placeholder="e.g. Applying domain analytics background toward Applied AI roles"
              />

              {/* Transferable Skills */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-600 dark:text-zinc-300 block">
                  Transferable Skills ({form.transitionContext.transferableSkills.length})
                </label>
                {form.transitionContext.transferableSkills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {form.transitionContext.transferableSkills.map((sk, idx) => (
                      <span
                        key={`${sk}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                      >
                        {sk}
                        <button
                          type="button"
                          aria-label={`Remove transferable skill ${sk}`}
                          onClick={() => setForm({
                            ...form,
                            transitionContext: {
                              ...form.transitionContext,
                              transferableSkills: form.transitionContext.transferableSkills.filter((_, i) => i !== idx),
                            },
                          })}
                          className="hover:text-red-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Input
                    id="dna-transferable-skill"
                    placeholder="e.g. SQL, Excel Modeling, Stakeholder Communication, Python"
                    value={newTransferableSkill}
                    onChange={(e) => setNewTransferableSkill(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const additions = parseCsv(newTransferableSkill);
                      if (additions.length === 0) return;
                      const merged = Array.from(new Set([...form.transitionContext.transferableSkills, ...additions]));
                      setForm({
                        ...form,
                        transitionContext: { ...form.transitionContext, transferableSkills: merged },
                      });
                      setNewTransferableSkill('');
                    }}
                    className="shrink-0 text-xs"
                  >
                    Add Skill
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* 1D: Self-Taught / Independent Learner Block */}
          {isSelfTaught && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-zinc-300">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                <span>Self-Directed Learning History</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Primary Learning Focus *"
                  id="dna-learning-focus"
                  value={form.learningHistory.selfTaughtFocus}
                  onChange={(e) => setForm({
                    ...form,
                    learningHistory: { ...form.learningHistory, selfTaughtFocus: e.target.value },
                  })}
                  placeholder="e.g. Backend Engineering with Python & FastAPI"
                />
                <Input
                  label="Self-Study Duration (Months)"
                  id="dna-learning-months"
                  type="number"
                  min={0}
                  max={240}
                  value={form.learningHistory.learningDurationMonths}
                  onChange={(e) => setForm({
                    ...form,
                    learningHistory: { ...form.learningHistory, learningDurationMonths: e.target.value },
                  })}
                  placeholder="e.g. 9"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-zinc-300 block mb-2">
                  Primary Learning Sources
                </label>
                <div className="flex flex-wrap gap-2">
                  {LEARNING_SOURCE_OPTIONS.map((source) => {
                    const active = form.learningHistory.learningSources.includes(source);
                    return (
                      <button
                        key={source}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setForm({
                          ...form,
                          learningHistory: {
                            ...form.learningHistory,
                            learningSources: toggleArrayValue(form.learningHistory.learningSources, source),
                          },
                        })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                          active
                            ? 'bg-[#E8E8FD] border-indigo-300 text-indigo-950 dark:bg-indigo-950/60 dark:border-indigo-700 dark:text-indigo-200'
                            : 'bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {source}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-600 dark:text-zinc-300 block">
                  Completed Courses / Curricula ({form.learningHistory.completedCoursesOrTracks.length})
                </label>
                {form.learningHistory.completedCoursesOrTracks.map((course, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
                    <span className="text-gray-800 dark:text-zinc-200">{course}</span>
                    <button
                      type="button"
                      aria-label="Remove course"
                      onClick={() => setForm({
                        ...form,
                        learningHistory: {
                          ...form.learningHistory,
                          completedCoursesOrTracks: form.learningHistory.completedCoursesOrTracks.filter((_, i) => i !== idx),
                        },
                      })}
                      className="text-gray-400 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input
                    id="dna-new-course"
                    placeholder="e.g. CS50x, Fast.ai Practical Deep Learning, Full Stack Open"
                    value={newCourse}
                    onChange={(e) => setNewCourse(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (!newCourse.trim()) return;
                      setForm({
                        ...form,
                        learningHistory: {
                          ...form.learningHistory,
                          completedCoursesOrTracks: [...form.learningHistory.completedCoursesOrTracks, newCourse.trim()],
                        },
                      });
                      setNewCourse('');
                    }}
                    className="shrink-0 text-xs"
                  >
                    Add Course
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Optional Education Toggle for Working Pro / Switcher / Self-Taught */}
          {!isCollegeOrFresher && (
            <div className="border-t border-gray-100 dark:border-zinc-800 pt-4">
              <button
                type="button"
                onClick={() => setShowOptionalEdu((v) => !v)}
                className="flex items-center justify-between w-full text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200"
              >
                <span>Optional Formal Education (Not Required)</span>
                {showOptionalEdu ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showOptionalEdu && <div className="mt-4">{renderEducationFields(false)}</div>}
            </div>
          )}

          {/* Internships (Student/Fresher) or Work Experience (Pro/Switcher/Self-Taught) */}
          <div className="border-t border-gray-100 dark:border-zinc-800 pt-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              {isCollegeOrFresher
                ? `Internships & Practical Roles (${displayedExperiences.length})`
                : `Work / Freelance Experience (${displayedExperiences.length})`}
            </h4>
            {displayedExperiences.map((item, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
                <div>
                  <span className="font-semibold text-gray-900 dark:text-zinc-100">{item.role}</span>
                  {item.organization && <span className="text-gray-500 dark:text-zinc-400"> at {item.organization}</span>}
                  <span className="text-gray-400 ml-2">({item.durationMonths} mo)</span>
                  {item.technologies?.length > 0 && (
                    <div className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                      Stack: {item.technologies.join(', ')}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Remove experience"
                  onClick={() => setForm({
                    ...form,
                    [experienceFieldKey]: displayedExperiences.filter((_, idx) => idx !== i),
                  })}
                  className="text-gray-400 hover:text-red-500 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {preservedOtherExperiences.length > 0 && (
              <p className="text-[11px] text-gray-400 dark:text-zinc-500">
                +{preservedOtherExperiences.length} existing {isCollegeOrFresher ? 'work experience' : 'internship'} record(s) preserved from earlier updates.
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <Input
                placeholder={isCollegeOrFresher ? 'Role (e.g. ML Intern)' : 'Role (e.g. Backend Engineer)'}
                value={newExperience.role}
                onChange={(e) => setNewExperience({ ...newExperience, role: e.target.value })}
              />
              <Input
                placeholder="Organization / Client"
                value={newExperience.organization}
                onChange={(e) => setNewExperience({ ...newExperience, organization: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Months"
                value={newExperience.durationMonths}
                onChange={(e) => setNewExperience({ ...newExperience, durationMonths: e.target.value })}
              />
              <Input
                placeholder="Tech used (comma separated)"
                value={newExperience.technologiesText}
                onChange={(e) => setNewExperience({ ...newExperience, technologiesText: e.target.value })}
              />
            </div>
            <Button type="button" variant="secondary" onClick={handleAddExperience} className="text-xs py-2">
              <Plus className="w-3.5 h-3.5 inline mr-1" /> {isCollegeOrFresher ? 'Add Internship / Role' : 'Add Work Role'}
            </Button>
          </div>

          {/* Certifications */}
          <div className="border-t border-gray-100 dark:border-zinc-800 pt-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Certifications ({form.certifications.length})
            </h4>
            {form.certifications.map((cert, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
                <span className="text-gray-800 dark:text-zinc-200 font-medium">
                  {cert.name} {cert.issuer ? `— ${cert.issuer}` : ''} {cert.year ? `(${cert.year})` : ''}
                </span>
                <button
                  type="button"
                  aria-label="Remove certification"
                  onClick={() => setForm({ ...form, certifications: form.certifications.filter((_, idx) => idx !== i) })}
                  className="text-gray-400 hover:text-red-500 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input placeholder="Certification name" value={newCert.name} onChange={(e) => setNewCert({ ...newCert, name: e.target.value })} />
              <Input placeholder="Issuer (e.g. AWS, DeepLearning.AI)" value={newCert.issuer} onChange={(e) => setNewCert({ ...newCert, issuer: e.target.value })} />
              <div className="flex gap-2">
                <Input type="number" placeholder="Year" value={newCert.year} onChange={(e) => setNewCert({ ...newCert, year: e.target.value })} />
                <Button type="button" variant="secondary" onClick={handleAddCert} className="shrink-0 text-xs">Add</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section 2: Technical Capabilities */}
      {currentSection === 'technical' && (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Listed skills are marked <strong>Self-Reported</strong> until backed by projects, internships, work roles, or skill assessments. Rate honestly from 0 to 5.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DOMAIN_META.map((domain) => {
              const entries = form.technicalCapabilities[domain.key] || [];
              const draft = skillDrafts[domain.key] || { name: '', level: 2 };

              return (
                <div key={domain.key} className="p-4 rounded-2xl border border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/50 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-zinc-300">
                    {domain.label}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setSkillDrafts((p) => ({ ...p, [domain.key]: { ...draft, name: e.target.value } }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSkill(domain.key);
                        }
                      }}
                      placeholder={domain.placeholder}
                      className="flex-1 px-3 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100"
                    />
                    <select
                      value={draft.level}
                      onChange={(e) => setSkillDrafts((p) => ({ ...p, [domain.key]: { ...draft, level: Number(e.target.value) } }))}
                      className="px-2 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100"
                    >
                      {[0, 1, 2, 3, 4, 5].map((lvl) => (
                        <option key={lvl} value={lvl}>{PROFICIENCY_LABELS[lvl]}</option>
                      ))}
                    </select>
                    <Button type="button" variant="secondary" onClick={() => handleAddSkill(domain.key)} className="px-3 py-2 text-xs">
                      Add
                    </Button>
                  </div>

                  {entries.length > 0 && (
                    <div className="space-y-1.5">
                      {entries.map((entry, idx) => (
                        <div key={entry.canonicalKey || entry.name} className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white dark:bg-zinc-900 rounded-lg border border-gray-100 dark:border-zinc-800 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            {entry.evidenceStatus !== 'self_reported_only' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" title={entry.evidenceStatus} />
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" title="Self-reported only" />
                            )}
                            <span className="font-medium text-gray-800 dark:text-zinc-200 truncate">{entry.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <select
                              aria-label={`Proficiency for ${entry.name}`}
                              value={entry.selfReportedLevel ?? 1}
                              onChange={(e) => handleUpdateSkillLevel(domain.key, idx, e.target.value)}
                              className="px-1.5 py-0.5 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded text-[11px] text-gray-700 dark:text-zinc-300"
                            >
                              {[0, 1, 2, 3, 4, 5].map((lvl) => (
                                <option key={lvl} value={lvl}>L{lvl}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              aria-label={`Remove ${entry.name}`}
                              onClick={() => handleRemoveSkill(domain.key, idx)}
                              className="text-gray-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section 3: Professional Evidence */}
      {currentSection === 'evidence' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="GitHub Username"
              id="dna-gh-user"
              value={form.githubProfile.username}
              onChange={(e) => setForm({ ...form, githubProfile: { ...form.githubProfile, username: e.target.value } })}
              placeholder="e.g. octocat"
            />
            <Input
              label="GitHub Profile URL"
              id="dna-gh-url"
              value={form.githubProfile.url}
              onChange={(e) => setForm({ ...form, githubProfile: { ...form.githubProfile, url: e.target.value } })}
              placeholder="https://github.com/username"
            />
            <Input
              label="Public Repositories (approx.)"
              id="dna-gh-repos"
              type="number"
              value={form.githubProfile.publicReposCount}
              onChange={(e) => setForm({ ...form, githubProfile: { ...form.githubProfile, publicReposCount: e.target.value } })}
              placeholder="e.g. 12"
            />
          </div>

          <div className="border-t border-gray-100 dark:border-zinc-800 pt-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Demonstrated Projects ({form.projects.length})
            </h4>
            {form.projects.map((proj, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900 dark:text-zinc-100">{proj.title}</span>
                    <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                      {proj.complexity}
                    </span>
                    {proj.tested && <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[10px]">Tested</span>}
                    {proj.deployed && <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-[10px]">Deployed</span>}
                  </div>
                  {proj.problemSolved && <p className="text-gray-600 dark:text-zinc-400">{proj.problemSolved}</p>}
                  {proj.technologies?.length > 0 && (
                    <div className="text-[11px] text-gray-500 dark:text-zinc-400">Tech: {proj.technologies.join(', ')}</div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Remove project"
                  onClick={() => setForm({ ...form, projects: form.projects.filter((_, idx) => idx !== i) })}
                  className="text-gray-400 hover:text-red-500 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <div className="p-4 rounded-2xl border border-dashed border-gray-200 dark:border-zinc-800 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  placeholder="Project title"
                  value={newProject.title}
                  onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                />
                <Select
                  value={newProject.complexity}
                  onChange={(e) => setNewProject({ ...newProject, complexity: e.target.value })}
                  options={[
                    { label: 'Beginner Complexity', value: 'Beginner' },
                    { label: 'Intermediate Complexity', value: 'Intermediate' },
                    { label: 'Advanced Complexity', value: 'Advanced' },
                    { label: 'Production-Grade', value: 'Production' },
                  ]}
                />
                <Input
                  placeholder="Technologies used (comma separated)"
                  value={newProject.technologiesText}
                  onChange={(e) => setNewProject({ ...newProject, technologiesText: e.target.value })}
                />
                <Input
                  placeholder="GitHub / Repo URL (optional)"
                  value={newProject.githubUrl}
                  onChange={(e) => setNewProject({ ...newProject, githubUrl: e.target.value })}
                />
              </div>
              <Input
                placeholder="Problem solved & measurable outcome (e.g. Built RAG pipeline cutting search latency by 40%)"
                value={newProject.problemSolved}
                onChange={(e) => setNewProject({ ...newProject, problemSolved: e.target.value })}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-zinc-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newProject.tested}
                      onChange={(e) => setNewProject({ ...newProject, tested: e.target.checked })}
                    />
                    Includes automated tests
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newProject.deployed}
                      onChange={(e) => setNewProject({ ...newProject, deployed: e.target.checked })}
                    />
                    Live deployed
                  </label>
                </div>
                <Button type="button" variant="secondary" onClick={handleAddProject} className="text-xs">
                  <Plus className="w-3.5 h-3.5 inline mr-1" /> Add Project Evidence
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section 4: Career Preferences */}
      {currentSection === 'preferences' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Primary Target Career Goal"
              id="dna-career-goal"
              value={form.careerGoal}
              onChange={(e) => setForm({ ...form, careerGoal: e.target.value })}
              options={ROLE_OPTIONS.map((r) => ({ label: r, value: r }))}
            />
            <Select
              label="Current Experience Level"
              id="dna-exp-level"
              value={form.experienceLevel}
              onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
              options={[
                { label: 'Student', value: 'Student' },
                { label: 'Fresher', value: 'Fresher' },
                { label: 'Beginner (Self-Taught / 0-1 yr)', value: 'Beginner' },
                { label: 'Intermediate (1-3 yrs)', value: 'Intermediate' },
                { label: 'Experienced (3+ yrs)', value: 'Experienced' },
                { label: 'Career Switcher', value: 'Career Switcher' },
              ]}
            />
            <Select
              label="Weekly Learning Availability"
              id="dna-hours"
              value={form.weeklyLearningTime}
              onChange={(e) => setForm({ ...form, weeklyLearningTime: Number(e.target.value) })}
              options={[
                { label: '3-5 hours / week', value: 5 },
                { label: '6-10 hours / week', value: 10 },
                { label: '11-15 hours / week', value: 15 },
                { label: '20+ hours / week', value: 20 },
              ]}
            />
            <Select
              label="Preferred Work Mode"
              id="dna-work-mode"
              value={form.careerPreferences.workMode}
              onChange={(e) => setForm({
                ...form,
                careerPreferences: { ...form.careerPreferences, workMode: e.target.value },
              })}
              options={[
                { label: 'Flexible', value: 'Flexible' },
                { label: 'Remote', value: 'Remote' },
                { label: 'Hybrid', value: 'Hybrid' },
                { label: 'Onsite', value: 'Onsite' },
              ]}
            />
            <Input
              label="Preferred Locations (comma separated)"
              id="dna-locations"
              value={form.careerPreferences.preferredLocations.join(', ')}
              onChange={(e) => setForm({
                ...form,
                careerPreferences: { ...form.careerPreferences, preferredLocations: parseCsv(e.target.value) },
              })}
              placeholder="e.g. Bengaluru, Remote, London"
            />
            <Input
              label="Preferred Industries (comma separated)"
              id="dna-industries"
              value={form.careerPreferences.industries.join(', ')}
              onChange={(e) => setForm({
                ...form,
                careerPreferences: { ...form.careerPreferences, industries: parseCsv(e.target.value) },
              })}
              placeholder="e.g. AI/SaaS, FinTech, HealthTech"
            />
            <Input
              label="Short-Term Goal (6-12 months)"
              id="dna-short-goal"
              value={form.careerPreferences.shortTermGoal}
              onChange={(e) => setForm({
                ...form,
                careerPreferences: { ...form.careerPreferences, shortTermGoal: e.target.value },
              })}
              placeholder={isWorkingPro
                ? 'e.g. Transition from Backend to Applied AI Engineer'
                : 'e.g. Land an Applied AI internship or Junior Engineer role'}
            />
            <Input
              label="Long-Term Goal (3-5 years)"
              id="dna-long-goal"
              value={form.careerPreferences.longTermGoal}
              onChange={(e) => setForm({
                ...form,
                careerPreferences: { ...form.careerPreferences, longTermGoal: e.target.value },
              })}
              placeholder="e.g. Lead production ML systems engineering"
            />
          </div>
        </div>
      )}

      {/* Section 5: Work Style & Interests */}
      {currentSection === 'workStyle' && (
        <div className="space-y-6">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400 block mb-2">
              Domain Interests
            </label>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((item) => {
                const selected = form.interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setForm({ ...form, interests: toggleArrayValue(form.interests, item) })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                      selected
                        ? 'bg-[#E8E8FD] border-indigo-300 text-indigo-950 dark:bg-indigo-950/60 dark:border-indigo-700 dark:text-indigo-200'
                        : 'bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Primary Problem-Solving Style"
              id="dna-problem-style"
              value={form.workPreferences.problemSolvingStyle}
              onChange={(e) => setForm({
                ...form,
                workPreferences: { ...form.workPreferences, problemSolvingStyle: e.target.value },
              })}
              options={[
                { label: 'Balanced', value: 'Balanced' },
                { label: 'Systems & Architecture', value: 'Systems & Architecture' },
                { label: 'Data & Modeling', value: 'Data & Modeling' },
                { label: 'Product & UX', value: 'Product & UX' },
                { label: 'Debugging & Optimization', value: 'Debugging & Optimization' },
              ]}
            />
            <Input
              label="Preferred Environments (comma separated)"
              id="dna-environments"
              value={form.workPreferences.preferredEnvironments.join(', ')}
              onChange={(e) => setForm({
                ...form,
                workPreferences: { ...form.workPreferences, preferredEnvironments: parseCsv(e.target.value) },
              })}
              placeholder="e.g. Early-stage Startup, Product Tech, Research Lab"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { key: 'researchVsProduct', left: 'Research', right: 'Product' },
              { key: 'individualVsCollaborative', left: 'Independent', right: 'Collaborative' },
              { key: 'analyticalVsCreative', left: 'Analytical', right: 'Creative' },
            ].map((slider) => (
              <div key={slider.key} className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-2">
                <div className="flex justify-between text-xs font-medium text-gray-600 dark:text-zinc-300">
                  <span>{slider.left}</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">{form.workPreferences[slider.key]}/5</span>
                  <span>{slider.right}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={form.workPreferences[slider.key]}
                  onChange={(e) => setForm({
                    ...form,
                    workPreferences: { ...form.workPreferences, [slider.key]: Number(e.target.value) },
                  })}
                  className="w-full accent-indigo-600"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
        {mode === 'onboarding' ? (
          <>
            <Button
              type="button"
              variant="ghost"
              disabled={currentStepIndex <= 0}
              onClick={() => setCurrentSection(STEPS[Math.max(0, currentStepIndex - 1)].id)}
            >
              Previous Step
            </Button>
            <div className="flex items-center gap-3">
              {currentStepIndex < STEPS.length - 1 ? (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setCurrentSection(STEPS[currentStepIndex + 1].id)}
                >
                  Next: {STEPS[currentStepIndex + 1].label}
                </Button>
              ) : (
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Saving Career DNA...' : (submitLabel || 'Complete Career DNA')}
                </Button>
              )}
            </div>
          </>
        ) : (
          <div className="ml-auto">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving Career DNA...' : (submitLabel || 'Save Career DNA Changes')}
            </Button>
          </div>
        )}
      </div>
    </form>
  );
};
