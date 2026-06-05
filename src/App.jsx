import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "natsukashi-simple-tree-v5";
const PREVIEW_STORAGE_KEY = "natsukashi-simple-tree-preview-v1";
const ONBOARDING_STEP_KEY = "natsukashi-onboarding-step-v1";
const ONBOARDING_DONE_KEY = "natsukashi-onboarding-done-v1";
const PREVIEW_ONBOARDING_STEP_KEY = "natsukashi-onboarding-step-preview-v1";
const PREVIEW_ONBOARDING_DONE_KEY = "natsukashi-onboarding-done-preview-v1";
const onboardingSteps = ["spouse", "parents", "children"];

const branchOptions = ["私", "父方", "母方", "配偶者側", "友人・知人", "その他"];
const positionOptions = [
  "祖父母世代",
  "親世代",
  "おじ・おば",
  "いとこ",
  "私",
  "きょうだい",
  "きょうだいの配偶者",
  "配偶者",
  "子ども",
  "子どもの配偶者",
  "孫",
  "友人・知人"
];
const storyTypeOptions = [
  "その人について知っていること",
  "私との思い出",
  "家族のつながり",
  "子どもたちへ伝えたいこと"
];
const defaultStorySections = [
  "私との思い出",
  "この人の好きだったこと",
  "よく話していたこと",
  "子どもたちに伝えたいこと"
];

const genealogyLayout = {
  personWidth: 108,
  meWidth: 128,
  boxHeight: 126,
  marriageGap: 34,
  generationGap: 60,
  siblingGap: 48,
  rootGap: 92,
  parentCoupleGap: 100,
  canvasSidePadding: 24
};

const samplePeople = [
  {
    id: "father",
    name: "父",
    relation: "父",
    branch: "父方",
    position: "親世代",
    note: "生前に話していた親戚のこと、子どものころの話を残す場所。",
    stories: [
      {
        id: "story-father-1",
        type: "家族のつながり",
        title: "父の甥たちの話",
        time: "私が大人になってから聞いた話",
        text: "父が話していた甥たちのこと。今は細かく思い出せないので、覚えている名前や関係から書き足していく。"
      }
    ]
  },
  {
    id: "mother",
    name: "母",
    relation: "母",
    branch: "母方",
    position: "親世代",
    note: "私がもっと聞いておけばよかったと思う話を、ここに集める。",
    stories: [
      {
        id: "story-mother-1",
        type: "私との思い出",
        title: "小さいころの私",
        time: "幼いころ",
        text: "私が小さいころ、どんな子だったか。母から聞いた断片を、思い出せる範囲で残しておく。"
      }
    ]
  },
  {
    id: "brother",
    name: "兄",
    relation: "兄",
    branch: "私",
    position: "きょうだい",
    parentId: "parents",
    note: "私と一緒に育った家族。子どもたちに残したい思い出を書く。",
    stories: []
  },
  {
    id: "me",
    name: "私",
    relation: "本人",
    branch: "私",
    position: "私",
    note: "子どもたちに、いつか読んでほしい私の話。",
    stories: [
      {
        id: "story-me-1",
        type: "子どもたちへ伝えたいこと",
        title: "このアプリを残す理由",
        time: "今",
        text: "私がいなくなったあと、聞きたいことが出てきた時に、少しでもここで答えを見つけられるように。"
      }
    ]
  },
  {
    id: "husband",
    name: "夫",
    relation: "夫",
    branch: "私",
    position: "配偶者",
    spouseOfId: "me",
    note: "私と一緒に家族を作ってきた人。",
    stories: []
  },
  {
    id: "child-1",
    name: "長男",
    relation: "長男",
    branch: "私",
    position: "子ども",
    parentId: "me",
    note: "この子に伝えたいこと、覚えておいてほしい家族の話。",
    stories: []
  },
  {
    id: "child-1-spouse",
    name: "長男の嫁",
    relation: "長男の嫁",
    branch: "私",
    position: "子どもの配偶者",
    spouseOfId: "child-1",
    note: "長男の家族として残しておきたいこと。",
    stories: []
  },
  {
    id: "child-2",
    name: "次男",
    relation: "次男",
    branch: "私",
    position: "子ども",
    parentId: "me",
    note: "この子に伝えたいこと、覚えておいてほしい家族の話。",
    stories: []
  },
  {
    id: "child-2-spouse",
    name: "次男の嫁",
    relation: "次男の嫁",
    branch: "私",
    position: "子どもの配偶者",
    spouseOfId: "child-2",
    note: "次男の家族として残しておきたいこと。",
    stories: []
  },
  {
    id: "grandchild-1",
    name: "孫 1",
    relation: "孫",
    branch: "私",
    position: "孫",
    parentId: "child-1",
    note: "いつか読んでくれたらうれしい、家族の話。",
    stories: []
  },
  {
    id: "grandchild-2",
    name: "孫 2",
    relation: "孫",
    branch: "私",
    position: "孫",
    parentId: "child-1",
    note: "いつか読んでくれたらうれしい、家族の話。",
    stories: []
  }
];

const starterPeople = [
  {
    id: "me",
    name: "私",
    realName: "",
    relation: "本人",
    branch: "私",
    position: "私",
    note: "子どもたちに、いつか読んでほしい私の話。",
    stories: []
  }
];

function createId(prefix) {
  if (window.crypto?.randomUUID) return `${prefix}-${window.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getDefaultTargetId(people, selectedPersonId) {
  if (selectedPersonId && people.some((person) => person.id === selectedPersonId)) {
    return selectedPersonId;
  }

  if (people.some((person) => person.id === "me")) return "me";
  return people[0]?.id ?? "";
}

function getPersonIdPrefix(person) {
  if (person.position === "子ども") return "child";
  if (person.position === "子どもの配偶者") return "child-spouse";
  if (person.position === "孫") return "grandchild";
  if (person.position === "配偶者") return "spouse";
  if (person.position === "親世代") return "parent";
  if (person.position === "きょうだい") return "sibling";
  if (person.position === "きょうだいの配偶者") return "sibling-spouse";
  return "person";
}

function loadPeopleFromStorage(storageKey) {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? ensureStarterPerson(normalizePeople(JSON.parse(saved))) : starterPeople;
  } catch {
    return starterPeople;
  }
}

function loadPeople() {
  return loadPeopleFromStorage(STORAGE_KEY);
}

function loadPreviewPeople() {
  return loadPeopleFromStorage(PREVIEW_STORAGE_KEY);
}

function normalizePeople(value) {
  if (!Array.isArray(value)) return starterPeople;

  return value.map((person) => ({
    id: person.id ?? createId("person"),
    name: person.name ?? "名前未入力",
    realName: person.realName ?? person.fullName ?? "",
    relation: person.relation ?? person.relationship ?? "",
    birthYear: person.birthYear ?? person.birth_year ?? person.yearOfBirth ?? "",
    birthplace: person.birthplace ?? person.birthPlace ?? "",
    branch: branchOptions.includes(person.branch) ? person.branch : inferBranch(person),
    position: positionOptions.includes(person.position)
      ? person.position
      : person.mapPosition ?? inferPosition(person),
    parentId: person.parentId ?? "",
    spouseOfId: person.spouseOfId ?? "",
    parentOfId: person.parentOfId ?? "",
    note: person.note ?? "",
    stories: Array.isArray(person.stories)
      ? person.stories
      : Array.isArray(person.memories)
        ? person.memories.map((memory) => ({
            id: memory.id ?? createId("story"),
            type: "私との思い出",
            title: memory.title ?? "思い出",
            time: memory.year ?? "",
            text: memory.text ?? ""
          }))
        : []
  }));
}

function ensureStarterPerson(people) {
  if (!people.length) return starterPeople;
  if (people.some((person) => person.id === "me" || person.position === "私")) return people;
  return [...starterPeople, ...people];
}

function loadOnboardingStepFromStorage(stepKey, doneKey, storageKey) {
  try {
    const savedStep = localStorage.getItem(stepKey);
    if (onboardingSteps.includes(savedStep)) return savedStep;
    if (localStorage.getItem(doneKey) === "done") return null;
    const saved = localStorage.getItem(storageKey);
    if (!saved) return onboardingSteps[0];
    const savedPeople = ensureStarterPerson(normalizePeople(JSON.parse(saved)));
    return isStarterTree(savedPeople) ? onboardingSteps[0] : null;
  } catch {
    return null;
  }
}

function loadOnboardingStep() {
  return loadOnboardingStepFromStorage(ONBOARDING_STEP_KEY, ONBOARDING_DONE_KEY, STORAGE_KEY);
}

function loadPreviewOnboardingStep() {
  return loadOnboardingStepFromStorage(
    PREVIEW_ONBOARDING_STEP_KEY,
    PREVIEW_ONBOARDING_DONE_KEY,
    PREVIEW_STORAGE_KEY
  );
}

function isStarterTree(people) {
  return people.length === 1 && (people[0].id === "me" || people[0].position === "私");
}

function isFirstTimePreviewMode() {
  return window.location.search.includes("preview=first");
}

function inferBranch(person) {
  const text = `${person.name ?? ""} ${person.relation ?? ""} ${person.note ?? ""}`;
  if (text.includes("父")) return "父方";
  if (text.includes("母")) return "母方";
  if (text.includes("子")) return "私";
  return "その他";
}

function inferPosition(person) {
  const text = `${person.name ?? ""} ${person.relation ?? ""} ${person.note ?? ""}`;
  if (text.includes("祖父") || text.includes("祖母")) return "祖父母世代";
  if (text.includes("父") || text.includes("母")) return "親世代";
  if (text.includes("おじ") || text.includes("おば")) return "おじ・おば";
  if (text.includes("子")) return "子ども";
  return "友人・知人";
}

function App() {
  const [isPreviewMode] = useState(isFirstTimePreviewMode);
  const [people, setPeople] = useState(() => (isPreviewMode ? loadPreviewPeople() : loadPeople()));
  const [selectedPersonId, setSelectedPersonId] = useState(null);
  const [isAddingPerson, setIsAddingPerson] = useState(false);
  const [isAddingStory, setIsAddingStory] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(() =>
    isPreviewMode ? loadPreviewOnboardingStep() : loadOnboardingStep()
  );
  const [isTreeUpdating, setIsTreeUpdating] = useState(false);
  const importInputRef = useRef(null);

  const selectedPerson = useMemo(
    () => people.find((person) => person.id === selectedPersonId) ?? null,
    [people, selectedPersonId]
  );

  useEffect(() => {
    localStorage.setItem(isPreviewMode ? PREVIEW_STORAGE_KEY : STORAGE_KEY, JSON.stringify(people));
  }, [isPreviewMode, people]);

  useEffect(() => {
    if (onboardingStep) {
      localStorage.setItem(
        isPreviewMode ? PREVIEW_ONBOARDING_STEP_KEY : ONBOARDING_STEP_KEY,
        onboardingStep
      );
    }
  }, [isPreviewMode, onboardingStep]);

  useEffect(() => {
    if (selectedPersonId && !selectedPerson) {
      setSelectedPersonId(null);
    }
  }, [selectedPerson, selectedPersonId]);

  function handleAddPerson(person) {
    const nextPerson = {
      id: createId(getPersonIdPrefix(person)),
      ...person,
      stories: []
    };
    setPeople((currentPeople) => [...currentPeople, nextPerson]);
    setSelectedPersonId(nextPerson.id);
    setIsAddingPerson(false);
    setIsAddingStory(false);
  }

  function handleOnboardingAnswer(answer) {
    const addedPeople = createOnboardingPeople(onboardingStep, answer, people);

    if (addedPeople.length) {
      setPeople((currentPeople) => [...currentPeople, ...addedPeople]);
      setSelectedPersonId(addedPeople[addedPeople.length - 1].id);
    }

    pulseTree();

    const currentIndex = onboardingSteps.indexOf(onboardingStep);
    const nextStep = onboardingSteps[currentIndex + 1] ?? null;

    if (nextStep) {
      setOnboardingStep(nextStep);
      localStorage.setItem(isPreviewMode ? PREVIEW_ONBOARDING_STEP_KEY : ONBOARDING_STEP_KEY, nextStep);
    } else {
      setOnboardingStep(null);
      localStorage.removeItem(isPreviewMode ? PREVIEW_ONBOARDING_STEP_KEY : ONBOARDING_STEP_KEY);
      localStorage.setItem(isPreviewMode ? PREVIEW_ONBOARDING_DONE_KEY : ONBOARDING_DONE_KEY, "done");
    }
  }

  function handleSkipOnboarding() {
    setOnboardingStep(null);
    localStorage.removeItem(isPreviewMode ? PREVIEW_ONBOARDING_STEP_KEY : ONBOARDING_STEP_KEY);
    localStorage.setItem(isPreviewMode ? PREVIEW_ONBOARDING_DONE_KEY : ONBOARDING_DONE_KEY, "done");
  }

  function pulseTree() {
    setIsTreeUpdating(false);
    window.setTimeout(() => setIsTreeUpdating(true), 20);
    window.setTimeout(() => setIsTreeUpdating(false), 950);
  }

  function handleAddStory(story) {
    if (!selectedPerson) return;

    setPeople((currentPeople) =>
      currentPeople.map((person) =>
        person.id === selectedPerson.id
          ? {
              ...person,
              stories: saveStorySection(person.stories, {
                title: story.title.trim(),
                text: story.text.trim()
              })
            }
          : person
      )
    );
    setIsAddingStory(false);
  }

  function handleSaveStorySection(section) {
    if (!selectedPerson) return;

    setPeople((currentPeople) =>
      currentPeople.map((person) =>
        person.id === selectedPerson.id
          ? { ...person, stories: saveStorySection(person.stories, section) }
          : person
      )
    );
  }

  function handleDeleteStorySection(section) {
    if (!selectedPerson) return;

    const shouldDelete = window.confirm("この項目を削除しますか？");
    if (!shouldDelete) return;

    setPeople((currentPeople) =>
      currentPeople.map((person) =>
        person.id === selectedPerson.id
          ? { ...person, stories: deleteStorySection(person.stories, section) }
          : person
      )
    );
  }

  function handleUpdatePerson(personId, updates) {
    setPeople((currentPeople) =>
      currentPeople.map((person) =>
        person.id === personId
          ? {
              ...person,
              ...updates
            }
          : person
      )
    );
  }

  function handleDeletePerson(personId) {
    const person = people.find((currentPerson) => currentPerson.id === personId);
    if (!person) return;

    const shouldDelete = window.confirm(`「${person.name}」を削除しますか？`);
    if (!shouldDelete) return;

    setPeople((currentPeople) =>
      currentPeople
        .filter((currentPerson) => currentPerson.id !== personId)
        .map((currentPerson) => ({
          ...currentPerson,
          parentId: currentPerson.parentId === personId ? "" : currentPerson.parentId,
          spouseOfId: currentPerson.spouseOfId === personId ? "" : currentPerson.spouseOfId,
          parentOfId: currentPerson.parentOfId === personId ? "" : currentPerson.parentOfId
        }))
    );
    setSelectedPersonId(null);
    setIsAddingStory(false);
  }

  function handleExportBackup() {
    const payload = {
      app: "natsukashi",
      type: "backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      people
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `natsukashi-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleImportClick() {
    importInputRef.current?.click();
  }

  function handleImportFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawPeople = Array.isArray(parsed) ? parsed : parsed?.people;

        if (!Array.isArray(rawPeople) || !rawPeople.length) {
          window.alert("このファイルには家族の記録が見つかりませんでした。natsukashi で保存したバックアップファイルか確認してください。");
          return;
        }

        const importedPeople = ensureStarterPerson(normalizePeople(rawPeople));
        const shouldImport = window.confirm(
          `${importedPeople.length}人ぶんの記録を読み込みます。\n今表示されている内容は、この記録に置き換わります。よろしいですか？`
        );
        if (!shouldImport) return;

        setPeople(importedPeople);
        setSelectedPersonId(null);
        setIsAddingPerson(false);
        setIsAddingStory(false);
        setOnboardingStep(null);
        localStorage.removeItem(isPreviewMode ? PREVIEW_ONBOARDING_STEP_KEY : ONBOARDING_STEP_KEY);
        localStorage.setItem(isPreviewMode ? PREVIEW_ONBOARDING_DONE_KEY : ONBOARDING_DONE_KEY, "done");
        window.alert("読み込みが完了しました。");
      } catch {
        window.alert("ファイルを読み込めませんでした。natsukashi で保存したバックアップファイルか確認してください。");
      }
    };

    reader.onerror = () => {
      window.alert("ファイルを読み込めませんでした。もう一度お試しください。");
    };

    reader.readAsText(file);
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="kicker">for my children</p>
          <h1>natsukashi</h1>
          <p className="intro">
            父と母から始まる家族の全体図。箱を押すと、その人について残したい話が開きます。
          </p>
        </div>
        <button className="primary-button hero-button" onClick={() => setIsAddingPerson(true)}>
          人を追加
        </button>
      </header>

      <section className="backup-bar" aria-label="データのバックアップ">
        <div className="backup-text">
          <strong>バックアップ</strong>
          <span>
            記録はこのブラウザの中だけに保存されます。ときどきファイルに保存しておくと、消えてしまう心配がありません。
          </span>
        </div>
        <div className="backup-actions">
          <button className="secondary-button compact-button" type="button" onClick={handleExportBackup}>
            バックアップを保存
          </button>
          <button className="secondary-button compact-button" type="button" onClick={handleImportClick}>
            バックアップから復元
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            style={{ display: "none" }}
            data-testid="import-backup-input"
          />
        </div>
      </section>

      {isPreviewMode ? (
        <section className="preview-banner" aria-label="初回体験プレビュー">
          <strong>初回ユーザーのプレビュー</strong>
          <p>これはお試し表示です。あなたの保存済みツリーは変更されません。</p>
          <button
            className="plain-button compact-button"
            onClick={() => {
              window.location.href = window.location.origin + window.location.pathname;
            }}
          >
            元のツリーに戻る
          </button>
        </section>
      ) : null}

      {onboardingStep ? (
        <OnboardingPanel
          step={onboardingStep}
          onAnswer={handleOnboardingAnswer}
          onSkip={handleSkipOnboarding}
        />
      ) : null}

      <section
        className={`content-grid ${onboardingStep ? "guided" : ""}`}
        aria-label="natsukashi memory workspace"
      >
        <SimpleTree
          people={people}
          selectedPersonId={selectedPerson?.id}
          isTreeUpdating={isTreeUpdating}
          onSelect={(personId) => {
            setSelectedPersonId(personId);
            setIsAddingStory(false);
          }}
          onAddPerson={() => setIsAddingPerson(true)}
        />

        {!onboardingStep ? (
          <PersonDetailPanel
            person={selectedPerson}
            onAddStory={() => setIsAddingStory(true)}
            isAddingStory={isAddingStory}
            onCancelStory={() => setIsAddingStory(false)}
            onSaveStory={handleAddStory}
            onSaveStorySection={handleSaveStorySection}
            onDeleteStorySection={handleDeleteStorySection}
            onUpdatePerson={handleUpdatePerson}
            onDeletePerson={handleDeletePerson}
          />
        ) : null}
      </section>

      {isAddingPerson ? (
        <AddPersonDialog
          people={people}
          selectedPersonId={selectedPerson?.id}
          onCancel={() => setIsAddingPerson(false)}
          onSave={handleAddPerson}
        />
      ) : null}
    </main>
  );
}

function SimpleTree({ people, selectedPersonId, isTreeUpdating, onSelect, onAddPerson }) {
  const canvasRef = useRef(null);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const tree = buildSimpleTree(people);
  const roots = buildGenealogyRoots(tree);
  const forestLayout = layoutGenealogyForest(roots, canvasWidth);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    function updateCanvasWidth() {
      setCanvasWidth(Math.floor(canvas.clientWidth));
    }

    updateCanvasWidth();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateCanvasWidth);
      return () => window.removeEventListener("resize", updateCanvasWidth);
    }

    const observer = new ResizeObserver(updateCanvasWidth);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="chart-card" aria-labelledby="chart-title">
      <div className="section-heading">
        <div>
          <p className="kicker">family tree</p>
          <h2 id="chart-title">全体図</h2>
        </div>
        <button className="secondary-button" onClick={onAddPerson}>
          人を追加
        </button>
      </div>

      <div className={`tree-paper genealogy-tree ${isTreeUpdating ? "tree-updated" : ""}`} ref={canvasRef}>
        <div className="tree-note">箱を押すと詳しい説明が出ます。人を追加すると自動で配置されます。</div>

        <div className="genealogy-canvas">
          <RenderedGenealogy
            layout={forestLayout}
            selectedPersonId={selectedPersonId}
            onSelect={onSelect}
          />
        </div>

        {tree.others.length ? (
          <div className="other-section-simple">
            <span className="row-label">その他の人</span>
            <PersonList
              people={tree.others}
              selectedPersonId={selectedPersonId}
              onSelect={onSelect}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function buildGenealogyRoots(tree) {
  const roots = [];
  const hasOwnParentGeneration = Boolean(tree.father || tree.mother || tree.siblings.length);
  const partnerParents = getParentsForPerson(tree, tree.partner);
  const shouldConnectPartnerParentsToExistingPartner = Boolean(
    tree.me && tree.partner && partnerParents.length
  );

  if (hasOwnParentGeneration) {
    const children = [...tree.siblings, tree.me]
      .filter(Boolean)
      .map((person) => buildPersonBranch(person, tree));

    roots.push({
      id: "root-parents",
      label: "父と母",
      left: tree.father,
      right: tree.mother,
      leftFallback: "父",
      rightFallback: "母",
      children
    });
  } else if (tree.me) {
    roots.push(buildPersonBranch(tree.me, tree));
  }

  if (partnerParents.length || tree.partnerSiblings.length) {
    const partnerChildren = [
      tree.partner && !shouldConnectPartnerParentsToExistingPartner
        ? buildPersonBranch(tree.partner, tree, {
            idPrefix: "partner-origin",
            includeSpouse: true,
            includeChildren: true
          })
        : null,
      ...tree.partnerSiblings.map((person) => buildPersonBranch(person, tree))
    ].filter(Boolean);

    roots.push({
      id: "root-partner-parents",
      label: "配偶者の親",
      left: partnerParents[0] ?? null,
      right: partnerParents[1] ?? null,
      leftFallback: "配偶者の親",
      rightFallback: partnerParents.length > 1 ? "" : null,
      connectToPersonId: shouldConnectPartnerParentsToExistingPartner ? tree.partner.id : null,
      children: partnerChildren
    });
  }

  return roots;
}

function buildPersonBranch(person, tree, options = {}, visited = new Set()) {
  const {
    idPrefix = "person",
    includeSpouse = true,
    includeChildren = true
  } = options;
  const personKey = `${idPrefix}-${person.id}`;

  if (visited.has(personKey)) {
    return {
      id: `${personKey}-cycle`,
      label: person.name,
      left: person,
      right: null,
      leftFallback: person.name,
      rightFallback: null,
      children: []
    };
  }

  const nextVisited = new Set(visited);
  nextVisited.add(personKey);

  const spouse = includeSpouse
    ? getSpouseForPerson(person, tree)
    : null;
  const children = includeChildren ? getChildrenForFamily(person, spouse, tree) : [];

  return {
    id: personKey,
    label: spouse ? `${person.name}と${spouse.name}` : person.name,
    left: person,
    right: spouse,
    leftFallback: person.name,
    rightFallback: spouse ? spouse.name : null,
    connectToPersonId: null,
    children: children.map((child) => buildPersonBranch(child, tree, {}, nextVisited))
  };
}

function getSpouseForPerson(person, tree) {
  if (!person) return null;
  if (person.id === tree.me?.id) return tree.partner;
  if (person.id === tree.partner?.id) return tree.me;
  return tree.spousesById.get(person.id) ?? null;
}

function getChildrenForFamily(person, spouse, tree) {
  const childrenById = new Map();

  [person, spouse].filter(Boolean).forEach((parent) => {
    const children = tree.childrenByParentId.get(parent.id) ?? [];
    children.forEach((child) => {
      childrenById.set(child.id, child);
    });
  });

  return [...childrenById.values()];
}

function layoutGenealogyForest(roots, availableWidth = 0) {
  if (!roots.length) {
    return {
      width: genealogyLayout.personWidth,
      height: genealogyLayout.boxHeight,
      roots: []
    };
  }

  const naturalRootLayouts = roots.map((root) => layoutGenealogyBranch(root));
  const availableTreeWidth = Math.max(0, availableWidth - genealogyLayout.canvasSidePadding * 2);
  const naturalForestWidth = getForestRequiredWidth(naturalRootLayouts);
  const expandedRootLayouts =
    availableTreeWidth > naturalForestWidth
      ? roots.map((root, index) => {
          const extraWidth = (availableTreeWidth - naturalForestWidth) / roots.length;
          return layoutGenealogyBranch(root, naturalRootLayouts[index].width + extraWidth);
        })
      : naturalRootLayouts;
  const rootLayouts = expandedRootLayouts;
  let cursor = 0;
  const placedRoots = rootLayouts.map((rootLayout, index) => {
    const placedRoot = {
      ...rootLayout,
      x: cursor,
      y: 0
    };
    cursor += rootLayout.width + (index === rootLayouts.length - 1 ? 0 : genealogyLayout.rootGap);
    return placedRoot;
  });

  placedRoots.forEach((rootLayout) => {
    if (!rootLayout.branch.connectToPersonId) return;

    const targetAnchor = findPersonAnchorInRoots(placedRoots, rootLayout.branch.connectToPersonId, rootLayout);
    if (!targetAnchor) return;

    rootLayout.x = targetAnchor.x - rootLayout.centerX;
  });

  preventRootCoupleOverlap(placedRoots);
  preventGenerationUnitOverlap(placedRoots);

  const initialBounds = getForestBounds(placedRoots);
  const finalWidth = Math.max(initialBounds.width, availableTreeWidth);
  const xShift =
    genealogyLayout.canvasSidePadding -
    initialBounds.minX +
    Math.max(0, finalWidth - initialBounds.width) / 2;
  placedRoots.forEach((rootLayout) => {
    rootLayout.x += xShift;
  });

  const shiftedBounds = getForestBounds(placedRoots);

  return {
    width: Math.max(shiftedBounds.maxX + genealogyLayout.canvasSidePadding, finalWidth + genealogyLayout.canvasSidePadding * 2),
    height: Math.max(...placedRoots.map((rootLayout) => rootLayout.height)),
    roots: placedRoots
  };
}

function getForestRequiredWidth(rootLayouts) {
  return rootLayouts.reduce(
    (totalWidth, rootLayout, index) =>
      totalWidth + rootLayout.width + (index === 0 ? 0 : genealogyLayout.rootGap),
    0
  );
}

function getForestBounds(placedRoots) {
  const rootBounds = placedRoots.flatMap((rootLayout) => [
    {
      minX: rootLayout.x,
      maxX: rootLayout.x + rootLayout.width
    },
    ...collectGenerationUnitBounds(rootLayout, rootLayout.x, rootLayout.y).map((bound) => ({
      minX: bound.left,
      maxX: bound.right
    }))
  ]);

  const minX = Math.min(...rootBounds.map((bound) => bound.minX));
  const maxX = Math.max(...rootBounds.map((bound) => bound.maxX));

  return {
    minX,
    maxX,
    width: maxX - minX
  };
}

function preventRootCoupleOverlap(placedRoots) {
  const rootsByCouplePosition = [...placedRoots].sort((firstRoot, secondRoot) => {
    const firstBounds = getRootCoupleBounds(firstRoot);
    const secondBounds = getRootCoupleBounds(secondRoot);
    return firstBounds.left - secondBounds.left;
  });

  for (let index = 1; index < rootsByCouplePosition.length; index += 1) {
    const previousRoot = rootsByCouplePosition[index - 1];
    const currentRoot = rootsByCouplePosition[index];
    const previousBounds = getRootCoupleBounds(previousRoot);
    const currentBounds = getRootCoupleBounds(currentRoot);
    const minimumLeft = previousBounds.right + genealogyLayout.parentCoupleGap;
    const shiftRight = minimumLeft - currentBounds.left;

    if (shiftRight > 0) {
      currentRoot.x += shiftRight;
    }
  }
}

function getRootCoupleBounds(rootLayout) {
  const left = rootLayout.x + rootLayout.unitX;

  return {
    left,
    right: left + rootLayout.unitWidth
  };
}

function preventGenerationUnitOverlap(placedRoots) {
  const maxPasses = Math.max(1, placedRoots.length * placedRoots.length * 8);

  for (let pass = 0; pass < maxPasses; pass += 1) {
    const overlap = findGenerationUnitOverlap(placedRoots);
    if (!overlap) return;
    overlap.root.x += overlap.shiftRight;
  }
}

function findGenerationUnitOverlap(placedRoots) {
  const rowsByY = new Map();

  placedRoots.forEach((rootLayout) => {
    collectGenerationUnitBounds(rootLayout, rootLayout.x, rootLayout.y, rootLayout).forEach((bound) => {
      const rowBounds = rowsByY.get(bound.y) ?? [];
      rowBounds.push(bound);
      rowsByY.set(bound.y, rowBounds);
    });
  });

  for (const rowBounds of rowsByY.values()) {
    const sortedBounds = rowBounds.sort((firstBound, secondBound) => firstBound.left - secondBound.left);

    for (let index = 1; index < sortedBounds.length; index += 1) {
      const previousBound = sortedBounds[index - 1];
      const currentBound = sortedBounds[index];
      if (previousBound.root === currentBound.root) continue;

      const minimumLeft =
        previousBound.right + getMinimumFamilyUnitGap(previousBound.layout, currentBound.layout);
      const shiftRight = minimumLeft - currentBound.left;

      if (shiftRight > 0) {
        return {
          root: currentBound.root,
          shiftRight
        };
      }
    }
  }

  return null;
}

function collectGenerationUnitBounds(layout, offsetX, offsetY, root = null) {
  const bounds = [
    {
      root,
      layout,
      y: offsetY,
      left: offsetX + layout.unitX,
      right: offsetX + layout.unitX + layout.unitWidth
    }
  ];

  layout.children.forEach((childLayout) => {
    bounds.push(
      ...collectGenerationUnitBounds(childLayout, offsetX + childLayout.x, offsetY + childLayout.y, root)
    );
  });

  return bounds;
}

function getMinimumFamilyUnitGap(firstLayout, secondLayout) {
  if (hasFamilyUnitCouple(firstLayout.branch) || hasFamilyUnitCouple(secondLayout.branch)) {
    return genealogyLayout.parentCoupleGap;
  }

  return genealogyLayout.siblingGap;
}

function hasFamilyUnitCouple(branch) {
  return Boolean(branch.right || branch.rightFallback);
}

function layoutGenealogyBranch(branch, minimumWidth = 0) {
  const unitWidth = getFamilyUnitWidth(branch);
  let childLayouts = branch.children.map((childBranch) => layoutGenealogyBranch(childBranch));
  const naturalChildrenWidth = getChildrenWidth(childLayouts);
  let width = Math.max(unitWidth, naturalChildrenWidth, minimumWidth);

  if (branch.children.length === 1 && width > childLayouts[0].width) {
    childLayouts = [layoutGenealogyBranch(branch.children[0], width)];
    width = Math.max(unitWidth, getChildrenWidth(childLayouts), minimumWidth);
  }

  const unitX = (width - unitWidth) / 2;
  const centerX = unitX + unitWidth / 2;
  const childConnectorX = getDirectChildConnectorX(branch, unitX);
  const children = [];
  const connectors = [];
  let height = genealogyLayout.boxHeight;

  if (childLayouts.length) {
    const childY = genealogyLayout.boxHeight + genealogyLayout.generationGap;
    const connectorY = genealogyLayout.boxHeight + genealogyLayout.generationGap / 2;
    const childGap = getDistributedChildGap(childLayouts, width);
    const childrenWidth = getChildrenWidth(childLayouts, childGap);
    const childStartX = (width - childrenWidth) / 2;
    let cursor = childStartX;

    childLayouts.forEach((childLayout) => {
      children.push({
        ...childLayout,
        x: cursor,
        y: childY
      });
      cursor += childLayout.width + childGap;
    });

    const childConnectorXs = children.map((childLayout) => childLayout.x + childLayout.childConnectorX);
    const horizontalConnectorPoints = [centerX, ...childConnectorXs];
    const horizontalStartX = Math.min(...horizontalConnectorPoints);
    const horizontalEndX = Math.max(...horizontalConnectorPoints);

    connectors.push({
      type: "vertical",
      x: centerX,
      y1: genealogyLayout.boxHeight,
      y2: connectorY
    });

    if (horizontalEndX > horizontalStartX) {
      connectors.push({
        type: "horizontal",
        x1: horizontalStartX,
        x2: horizontalEndX,
        y: connectorY
      });
    }

    childConnectorXs.forEach((childConnectorX) => {
      connectors.push({
        type: "vertical",
        x: childConnectorX,
        y1: connectorY,
        y2: childY
      });
    });

    height = childY + Math.max(...childLayouts.map((childLayout) => childLayout.height));
  }

  return {
    branch,
    width,
    height,
    unitWidth,
    unitX,
    centerX,
    childConnectorX,
    children,
    connectors
  };
}

function getChildrenWidth(childLayouts, gap = genealogyLayout.siblingGap) {
  if (!childLayouts.length) return 0;

  return childLayouts.reduce(
    (sum, childLayout, index) =>
      sum + childLayout.width + (index === 0 ? 0 : gap),
    0
  );
}

function getDistributedChildGap(childLayouts, availableWidth) {
  if (childLayouts.length < 2) return 0;

  const childWidths = childLayouts.reduce((sum, childLayout) => sum + childLayout.width, 0);
  const availableGap = (availableWidth - childWidths) / (childLayouts.length - 1);

  return Math.max(genealogyLayout.siblingGap, availableGap);
}

function getFamilyUnitWidth(branch) {
  const leftWidth = isMePerson(branch.left) ? genealogyLayout.meWidth : genealogyLayout.personWidth;
  const hasRight = Boolean(branch.right || branch.rightFallback);

  if (!hasRight) return leftWidth;

  return leftWidth + genealogyLayout.marriageGap + genealogyLayout.personWidth;
}

function getDirectChildConnectorX(branch, unitX) {
  const leftWidth = isMePerson(branch.left) ? genealogyLayout.meWidth : genealogyLayout.personWidth;
  return unitX + leftWidth / 2;
}

function RenderedGenealogy({ layout, selectedPersonId, onSelect }) {
  const lines = collectGenealogyLines(layout);
  const generationRows = collectGenealogyGenerationRows(layout);

  if (!layout.roots.length) {
    return <div className="empty-slot">人を追加できます</div>;
  }

  return (
    <div
      className="genealogy-board"
      style={{
        width: `${layout.width}px`,
        height: `${layout.height}px`
      }}
    >
      <svg
        className="genealogy-lines"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        aria-hidden="true"
      >
        {lines.map((line, index) => (
          <line
            key={`${line.type}-${index}`}
            className="genealogy-line"
            x1={line.x1}
            x2={line.x2}
            y1={line.y1}
            y2={line.y2}
          />
        ))}
      </svg>

      {generationRows.map((row) => (
        <section
          className="genealogy-generation-row"
          key={row.id}
          aria-label={row.label}
          style={{
            top: `${row.y}px`,
            height: `${genealogyLayout.boxHeight}px`
          }}
        >
          {row.items.map((item) => (
            <div
              className="positioned-family-unit"
              key={item.layout.branch.id}
              style={{
                left: `${item.x + item.layout.unitX}px`,
                top: 0,
                width: `${item.layout.unitWidth}px`
              }}
            >
              <GenealogyFamilyUnit
                branch={item.layout.branch}
                selectedPersonId={selectedPersonId}
                onSelect={onSelect}
              />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function GenealogyFamilyUnit({ branch, selectedPersonId, onSelect }) {
  const hasRight = Boolean(branch.right || branch.rightFallback);

  return (
    <div className={`strict-family-unit ${hasRight ? "" : "single"}`} aria-label={branch.label}>
      <div className="strict-family-member">
        {isMePerson(branch.left) ? (
          <MeCard
            person={branch.left}
            isSelected={branch.left?.id === selectedPersonId}
            onSelect={() => branch.left && onSelect(branch.left.id)}
          />
        ) : (
          <PersonBox
            person={branch.left}
            fallbackLabel={branch.leftFallback}
            isSelected={branch.left?.id === selectedPersonId}
            onSelect={() => branch.left && onSelect(branch.left.id)}
          />
        )}
      </div>

      {hasRight ? (
        <>
          <span className="strict-marriage-line" aria-hidden="true" />
          <div className="strict-family-member">
            <PersonBox
              person={branch.right}
              fallbackLabel={branch.rightFallback}
              isSelected={branch.right?.id === selectedPersonId}
              onSelect={() => branch.right && onSelect(branch.right.id)}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

function collectGenealogyGenerationRows(layout) {
  const rowsByY = new Map();

  layout.roots.forEach((rootLayout) => {
    collectBranchGenerationRows(rootLayout, rootLayout.x, rootLayout.y, rowsByY);
  });

  return [...rowsByY.entries()]
    .sort(([firstY], [secondY]) => firstY - secondY)
    .map(([y, items], index) => ({
      id: `generation-${index}-${y}`,
      label: getGenerationLabel(items, index),
      y,
      items: items.sort((firstItem, secondItem) => {
        const firstCenter = firstItem.x + firstItem.layout.centerX;
        const secondCenter = secondItem.x + secondItem.layout.centerX;
        return firstCenter - secondCenter;
      })
    }));
}

function collectBranchGenerationRows(layout, offsetX, offsetY, rowsByY) {
  const rowItems = rowsByY.get(offsetY) ?? [];
  rowItems.push({
    layout,
    x: offsetX
  });
  rowsByY.set(offsetY, rowItems);

  layout.children.forEach((childLayout) => {
    collectBranchGenerationRows(childLayout, offsetX + childLayout.x, offsetY + childLayout.y, rowsByY);
  });
}

function getGenerationLabel(items, index) {
  const peopleInRow = items.flatMap(({ layout }) => [layout.branch.left, layout.branch.right].filter(Boolean));

  if (peopleInRow.some((person) => person.position === "親世代" || person.relation === "父" || person.relation === "母")) {
    return "親世代";
  }

  if (peopleInRow.some((person) => isMePerson(person) || person.position === "きょうだい")) {
    return "私・きょうだい世代";
  }

  if (peopleInRow.some((person) => person.position === "子ども" || person.position === "子どもの配偶者")) {
    return "子ども世代";
  }

  if (peopleInRow.some((person) => person.position === "孫")) {
    return "孫世代";
  }

  return `世代 ${index + 1}`;
}

function collectGenealogyLines(layout) {
  const lines = [];

  layout.roots.forEach((rootLayout) => {
    collectBranchLines(rootLayout, rootLayout.x, rootLayout.y, lines);
  });

  layout.roots.forEach((rootLayout) => {
    collectExternalParentLine(rootLayout, layout.roots, lines);
  });

  return lines;
}

function collectExternalParentLine(rootLayout, roots, lines) {
  if (!rootLayout.branch.connectToPersonId) return;

  const targetAnchor = findPersonAnchorInRoots(roots, rootLayout.branch.connectToPersonId, rootLayout);
  if (!targetAnchor) return;

  const sourceX = rootLayout.x + rootLayout.centerX;
  const sourceY = rootLayout.y + genealogyLayout.boxHeight;
  const connectorY = rootLayout.y + genealogyLayout.boxHeight + genealogyLayout.generationGap / 2;

  lines.push({
    type: "vertical",
    x1: sourceX,
    x2: sourceX,
    y1: sourceY,
    y2: connectorY
  });

  if (sourceX !== targetAnchor.x) {
    lines.push({
      type: "horizontal",
      x1: Math.min(sourceX, targetAnchor.x),
      x2: Math.max(sourceX, targetAnchor.x),
      y1: connectorY,
      y2: connectorY
    });
  }

  lines.push({
    type: "vertical",
    x1: targetAnchor.x,
    x2: targetAnchor.x,
    y1: connectorY,
    y2: targetAnchor.y
  });
}

function findPersonAnchorInRoots(roots, personId, ignoredRoot = null) {
  for (const rootLayout of roots) {
    if (rootLayout === ignoredRoot) continue;

    const anchor = findPersonAnchor(rootLayout, personId, rootLayout.x, rootLayout.y);
    if (anchor) return anchor;
  }

  return null;
}

function findPersonAnchor(layout, personId, offsetX, offsetY) {
  const leftWidth = isMePerson(layout.branch.left) ? genealogyLayout.meWidth : genealogyLayout.personWidth;

  if (layout.branch.left?.id === personId) {
    return {
      x: offsetX + layout.unitX + leftWidth / 2,
      y: offsetY
    };
  }

  if (layout.branch.right?.id === personId) {
    return {
      x: offsetX + layout.unitX + leftWidth + genealogyLayout.marriageGap + genealogyLayout.personWidth / 2,
      y: offsetY
    };
  }

  for (const childLayout of layout.children) {
    const anchor = findPersonAnchor(childLayout, personId, offsetX + childLayout.x, offsetY + childLayout.y);
    if (anchor) return anchor;
  }

  return null;
}

function collectBranchLines(layout, offsetX, offsetY, lines) {
  layout.connectors.forEach((connector) => {
    if (connector.type === "vertical") {
      lines.push({
        type: connector.type,
        x1: offsetX + connector.x,
        x2: offsetX + connector.x,
        y1: offsetY + connector.y1,
        y2: offsetY + connector.y2
      });
    } else {
      lines.push({
        type: connector.type,
        x1: offsetX + connector.x1,
        x2: offsetX + connector.x2,
        y1: offsetY + connector.y,
        y2: offsetY + connector.y
      });
    }
  });

  layout.children.forEach((childLayout) => {
    collectBranchLines(childLayout, offsetX + childLayout.x, offsetY + childLayout.y, lines);
  });
}

function isMePerson(person) {
  return person?.id === "me" || person?.position === "私";
}

function OnboardingPanel({ step, onAnswer, onSkip }) {
  const content = {
    spouse: {
      label: "1 / 3",
      title: "あなたの隣に、配偶者を置きますか？",
      help: "答えると、すぐにツリーへ加わります。",
      yes: "置く",
      no: "いいえ"
    },
    parents: {
      label: "2 / 3",
      title: "あなたの上に、父と母を置きますか？",
      help: "あとから名前や思い出を書き込めます。",
      yes: "置く",
      no: "いいえ"
    },
    children: {
      label: "3 / 3",
      title: "あなたの下に、子どもを置きますか？",
      help: "まず1人だけ置きます。あとから何人でも増やせます。",
      yes: "置く",
      no: "いまは追加しない"
    }
  }[step];

  if (!content) return null;

  return (
    <section className="onboarding-card" aria-label="初期設定">
      <span className="onboarding-step">{content.label}</span>
      <h2>{content.title}</h2>
      <p>{content.help}</p>
      <div className="onboarding-actions">
        <button className="primary-button onboarding-button" onClick={() => onAnswer("yes")}>
          {content.yes}
        </button>
        <button className="secondary-button onboarding-button" onClick={() => onAnswer("no")}>
          {content.no}
        </button>
      </div>
      <button className="plain-button compact-button onboarding-skip" onClick={onSkip}>
        あとで自分で追加する
      </button>
    </section>
  );
}

function createOnboardingPeople(step, answer, people) {
  if (answer !== "yes") return [];

  if (step === "spouse") {
    const hasSpouse = people.some((person) => person.spouseOfId === "me" || person.position === "配偶者");
    if (hasSpouse) return [];

    return [
      {
        id: createId("spouse"),
        name: "配偶者",
        realName: "",
        relation: "配偶者",
        branch: "私",
        position: "配偶者",
        parentId: "",
        spouseOfId: "me",
        parentOfId: "",
        note: "一緒に家族を作ってきた人。",
        stories: []
      }
    ];
  }

  if (step === "parents") {
    const nextPeople = [];
    const hasFather = people.some((person) => person.id === "father" || person.relation === "父" || person.name === "父");
    const hasMother = people.some((person) => person.id === "mother" || person.relation === "母" || person.name === "母");

    if (!hasFather) {
      nextPeople.push({
        id: "father",
        name: "父",
        realName: "",
        relation: "父",
        branch: "父方",
        position: "親世代",
        parentId: "",
        spouseOfId: "",
        parentOfId: "",
        note: "父について残したいことを書く場所。",
        stories: []
      });
    }

    if (!hasMother) {
      nextPeople.push({
        id: "mother",
        name: "母",
        realName: "",
        relation: "母",
        branch: "母方",
        position: "親世代",
        parentId: "",
        spouseOfId: "",
        parentOfId: "",
        note: "母について残したいことを書く場所。",
        stories: []
      });
    }

    return nextPeople;
  }

  if (step === "children") {
    const hasChild = people.some((person) => person.parentId === "me" || person.position === "子ども");
    if (hasChild) return [];

    return [
      {
        id: createId("child"),
        name: "子ども",
        realName: "",
        relation: "子ども",
        branch: "私",
        position: "子ども",
        parentId: "me",
        spouseOfId: "",
        parentOfId: "",
        note: "この子に伝えたいこと、覚えておいてほしい家族の話。",
        stories: []
      }
    ];
  }

  return [];
}

function getParentsForPerson(tree, person) {
  if (!tree || !person) return [];
  return tree.parentsByChildId.get(person.id) ?? [];
}

function buildSimpleTree(people) {
  const spousesById = new Map();
  const parentsByChildId = new Map();

  people.forEach((person) => {
    if (!person.spouseOfId) return;
    if (!spousesById.has(person.spouseOfId)) {
      spousesById.set(person.spouseOfId, person);
    }
  });

  people.forEach((person) => {
    if (!person.parentOfId) return;
    const parents = parentsByChildId.get(person.parentOfId) ?? [];
    parents.push(person);
    parentsByChildId.set(person.parentOfId, parents);
  });

  const tree = {
    father: findFirst(people, (person) => person.id === "father" || person.relation === "父" || person.name === "父"),
    mother: findFirst(people, (person) => person.id === "mother" || person.relation === "母" || person.name === "母"),
    me: findFirst(people, (person) => person.position === "私" || person.id === "me"),
    siblings: [],
    partnerSiblings: [],
    partner: null,
    children: [],
    childSpouses: [],
    grandchildren: [],
    others: [],
    spousesById,
    parentsByChildId,
    childrenByParentId: new Map()
  };

  tree.partner =
    (tree.me ? spousesById.get(tree.me.id) : null) ??
    findFirst(people, (person) => !person.spouseOfId && (person.position === "配偶者" || person.relation === "夫" || person.relation === "妻"));
  const partnerSiblingGroupId = tree.partner ? getSyntheticParentGroupId(tree.partner) : "";

  people.forEach((person) => {
    if (person.spouseOfId) return;
    if (person.parentOfId) return;
    if (person.position === "私") return;
    if (person.id === tree.father?.id || person.id === tree.mother?.id) return;
    if (person.id === tree.partner?.id) return;

    if (partnerSiblingGroupId && person.parentId === partnerSiblingGroupId) {
      tree.partnerSiblings.push(person);
    } else if (person.position === "きょうだい") {
      tree.siblings.push(person);
    } else if (person.parentId === "parents") {
      tree.siblings.push(person);
    } else if (person.parentId === tree.me?.id || (!person.parentId && person.position === "子ども")) {
      tree.children.push(person);
    } else if (person.parentId) {
      tree.grandchildren.push(person);
    } else {
      tree.others.push(person);
    }
  });

  people.forEach((person) => {
    if (person.spouseOfId || person.parentOfId || !person.parentId || person.parentId === "parents") return;
    const children = tree.childrenByParentId.get(person.parentId) ?? [];
    children.push(person);
    tree.childrenByParentId.set(person.parentId, children);
  });

  return tree;
}

function findFirst(people, predicate) {
  return people.find(predicate) ?? null;
}

function PersonList({ people, selectedPersonId, onSelect, compact = false, emptyLabel = "まだ未入力" }) {
  if (!people.length) {
    return emptyLabel ? <div className="empty-slot">{emptyLabel}</div> : null;
  }

  return (
    <div className={`person-list ${compact ? "compact" : ""}`}>
      {people.map((person) => (
        <PersonBox
          key={person.id}
          person={person}
          isSelected={person.id === selectedPersonId}
          onSelect={() => onSelect(person.id)}
        />
      ))}
    </div>
  );
}

function PersonBox({ person, isSelected, onSelect, fallbackLabel = "未入力" }) {
  if (!person) {
    return (
      <div className="person-box placeholder">
        <span className="person-name">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <button
      className={`person-box ${isSelected ? "selected" : ""}`}
      data-person-id={person.id}
      data-parent-id={person.parentId || undefined}
      data-spouse-of-id={person.spouseOfId || undefined}
      onClick={onSelect}
    >
      <span className="person-name">{person.name}</span>
      <span className={`person-real-name ${person.realName ? "" : "empty"}`}>
        {person.realName || "名前を入力"}
      </span>
      <span className="story-count">{getVisibleStoryCount(person.stories)}件の話</span>
    </button>
  );
}

function MeCard({ person, isSelected, onSelect }) {
  if (!person) return null;

  return (
    <button
      className={`me-box ${isSelected ? "selected" : ""}`}
      data-person-id={person.id}
      data-parent-id={person.parentId || undefined}
      data-spouse-of-id={person.spouseOfId || undefined}
      onClick={onSelect}
    >
      <span className="me-label">私</span>
      <strong>{person.name}</strong>
      <span className={`person-real-name ${person.realName ? "" : "empty"}`}>
        {person.realName || "名前を入力"}
      </span>
      <span>{getVisibleStoryCount(person.stories)}件の話</span>
    </button>
  );
}

function formatBirthDetails(person) {
  const details = [
    person.birthYear ? `生年: ${person.birthYear}` : null,
    person.birthplace ? `出生地: ${person.birthplace}` : null
  ].filter(Boolean);

  return details.length ? details.join(" / ") : "生年・出生地は未入力";
}

function getStorySections(stories = []) {
  const storedStories = Array.isArray(stories) ? stories : [];
  const defaultSections = defaultStorySections
    .map((title) => {
      const storedSection = storedStories.find((story) => story.title === title);
      if (storedSection?.hidden) return null;

      return {
        id: storedSection?.id ?? `default-${title}`,
        title,
        text: storedSection?.text ?? "",
        isDefault: true,
        isStored: Boolean(storedSection)
      };
    })
    .filter(Boolean);
  const customSections = storedStories
    .filter((story) => !story.hidden && !defaultStorySections.includes(story.title))
    .map((story) => ({
      id: story.id,
      title: story.title || story.type || "自由メモ",
      text: story.text ?? "",
      isDefault: false,
      isStored: true
    }));

  return [...defaultSections, ...customSections];
}

function getVisibleStoryCount(stories = []) {
  if (!Array.isArray(stories)) return 0;
  return stories.filter((story) => !story.hidden && (story.text ?? "").trim()).length;
}

function saveStorySection(stories = [], section) {
  const title = section.title.trim();
  const text = section.text.trim();
  if (!title) return stories;

  const existingIndex = stories.findIndex(
    (story) => story.id === section.id || story.title === title
  );
  const nextStory = {
    id: existingIndex >= 0 ? stories[existingIndex].id : createId("story-section"),
    type: "story-section",
    title,
    time: "",
    text,
    hidden: false
  };

  if (existingIndex >= 0) {
    return stories.map((story, index) => (index === existingIndex ? nextStory : story));
  }

  return [...stories, nextStory];
}

function deleteStorySection(stories = [], section) {
  if (section.isDefault) {
    const existingIndex = stories.findIndex(
      (story) => story.id === section.id || story.title === section.title
    );
    const hiddenSection = {
      id: existingIndex >= 0 ? stories[existingIndex].id : createId("story-section"),
      type: "story-section",
      title: section.title,
      time: "",
      text: existingIndex >= 0 ? stories[existingIndex].text ?? "" : "",
      hidden: true
    };

    if (existingIndex >= 0) {
      return stories.map((story, index) => (index === existingIndex ? hiddenSection : story));
    }

    return [...stories, hiddenSection];
  }

  return stories.filter((story) => story.id !== section.id && story.title !== section.title);
}

function PersonDetailPanel({
  person,
  onAddStory,
  isAddingStory,
  onCancelStory,
  onSaveStory,
  onSaveStorySection,
  onDeleteStorySection,
  onUpdatePerson,
  onDeletePerson
}) {
  const [isEditingPerson, setIsEditingPerson] = useState(false);

  useEffect(() => {
    setIsEditingPerson(false);
  }, [person?.id]);

  if (!person) {
    return (
      <aside className="detail-card empty-detail">
        <h2>箱を押してください</h2>
        <p>全体図の「父」「母」「私」「子ども」などの箱を押すと、詳しい説明が出ます。</p>
      </aside>
    );
  }

  return (
    <aside className="detail-card" aria-label={`${person.name}の記録`}>
      <div className="detail-top">
        <div>
          <span className="category-pill">{person.branch} · {person.position}</span>
          <h2>{person.name}</h2>
          <p className="relation-line">
            {person.realName ? `名前: ${person.realName}` : "名前はまだ未入力"}
          </p>
          <p className="relation-line">
            {person.relation ? `続柄: ${person.relation}` : "続柄はまだ未入力"}
          </p>
          <p className="relation-line">
            {formatBirthDetails(person)}
          </p>
        </div>
        <div className="detail-actions">
          <button className="secondary-button compact-button" onClick={() => setIsEditingPerson(true)}>
            プロフィールを編集
          </button>
          <button className="primary-button compact-button" onClick={onAddStory}>
            項目を追加
          </button>
          <button className="danger-button compact-button" onClick={() => onDeletePerson(person.id)}>
            削除
          </button>
        </div>
      </div>

      {isEditingPerson ? (
        <PersonEditForm
          person={person}
          onCancel={() => setIsEditingPerson(false)}
          onSave={(updates) => {
            onUpdatePerson(person.id, updates);
            setIsEditingPerson(false);
          }}
        />
      ) : null}

      {person.note ? (
        <div className="profile-note">
          <strong>ひとことメモ</strong>
          <p>{person.note}</p>
        </div>
      ) : null}

      <div className="prompt-box" aria-label="思い出を残すためのヒント">
        <strong>思い出を書くヒント</strong>
        <p>これはヒントです。下の項目の「編集」から思い出を書き足せます。</p>
        <p>新しい項目が必要なときだけ「項目を追加」を押してください。</p>
        <button className="secondary-button compact-button prompt-action" type="button" onClick={onAddStory}>
          項目を追加
        </button>
      </div>

      {isAddingStory ? (
        <AddStoryForm onCancel={onCancelStory} onSave={onSaveStory} />
      ) : null}

      <section className="stories-section" aria-labelledby="stories-title">
        <h3 id="stories-title">残した話</h3>
        <StorySectionList
          sections={getStorySections(person.stories)}
          onSaveSection={onSaveStorySection}
          onDeleteSection={onDeleteStorySection}
        />
      </section>
    </aside>
  );
}

function StorySectionList({ sections, onSaveSection, onDeleteSection }) {
  const [editingSectionId, setEditingSectionId] = useState(null);

  useEffect(() => {
    setEditingSectionId(null);
  }, [sections.map((section) => section.id).join("|")]);

  return (
    <div className="story-section-list">
      {sections.map((section) => (
        <StorySectionCard
          key={section.id}
          section={section}
          isEditing={editingSectionId === section.id}
          onEdit={() => setEditingSectionId(section.id)}
          onCancel={() => setEditingSectionId(null)}
          onSave={(updates) => {
            onSaveSection({ ...section, ...updates });
            setEditingSectionId(null);
          }}
          onDelete={() => {
            onDeleteSection(section);
            setEditingSectionId(null);
          }}
        />
      ))}
    </div>
  );
}

function StorySectionCard({ section, isEditing, onEdit, onCancel, onSave, onDelete }) {
  return (
    <article className={`story-section-card ${section.text ? "" : "empty"}`}>
      <div className="story-section-head">
        <h4>{section.title}</h4>
        {!isEditing ? (
          <div className="story-section-actions">
            <button className="secondary-button compact-button" type="button" onClick={onEdit}>
              編集
            </button>
            <button className="plain-button compact-button" type="button" onClick={onDelete}>
              削除
            </button>
          </div>
        ) : null}
      </div>

      {isEditing ? (
        <StorySectionEditForm section={section} onCancel={onCancel} onSave={onSave} />
      ) : section.text ? (
        <p>{section.text}</p>
      ) : (
        <p className="empty-state">まだ書かれていません。編集して少しずつ書き足せます。</p>
      )}
    </article>
  );
}

function StorySectionEditForm({ section, onCancel, onSave }) {
  const [form, setForm] = useState({
    title: section.title,
    text: section.text ?? ""
  });

  function updateField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) return;

    onSave({
      title,
      text: form.text.trim()
    });
  }

  return (
    <form className="story-section-form" onSubmit={handleSubmit} aria-label={`${section.title}を編集`}>
      {!section.isDefault ? (
        <label>
          項目名
          <input
            data-testid="story-section-title"
            value={form.title}
            onChange={(event) => updateField("title", event.target.value)}
            placeholder="例: 料理の思い出"
          />
        </label>
      ) : null}

      <label>
        本文
        <textarea
          data-testid="story-section-text"
          value={form.text}
          onChange={(event) => updateField("text", event.target.value)}
          placeholder="思い出したことを、この欄に少しずつ書き足せます。"
          rows={7}
        />
      </label>

      <div className="form-actions">
        <button className="plain-button" type="button" onClick={onCancel}>
          キャンセル
        </button>
        <button className="primary-button" type="submit">
          保存
        </button>
      </div>
    </form>
  );
}

function PersonEditForm({ person, onCancel, onSave }) {
  const [form, setForm] = useState({
    name: person.name,
    realName: person.realName ?? "",
    relation: person.relation ?? "",
    birthYear: person.birthYear ?? "",
    birthplace: person.birthplace ?? "",
    note: person.note ?? ""
  });

  function updateField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return;

    onSave({
      name,
      realName: form.realName.trim(),
      relation: form.relation.trim(),
      birthYear: form.birthYear.trim(),
      birthplace: form.birthplace.trim(),
      note: form.note.trim()
    });
  }

  return (
    <form className="person-edit-form" onSubmit={handleSubmit} aria-label="人物情報を編集するフォーム">
      <label>
        カード表示名
        <input
          data-testid="edit-person-label"
          value={form.name}
          onChange={(event) => updateField("name", event.target.value)}
          placeholder="例: 父、兄、長男"
        />
      </label>

      <label>
        名前
        <input
          data-testid="edit-person-real-name"
          value={form.realName}
          onChange={(event) => updateField("realName", event.target.value)}
          placeholder="例: 山田 太郎"
        />
        <span className="field-help">四角の下の段に出ます。空欄のままでも大丈夫です。</span>
      </label>

      <label>
        続柄・呼び方
        <input
          data-testid="edit-person-relation"
          value={form.relation}
          onChange={(event) => updateField("relation", event.target.value)}
          placeholder="例: 父、母、長男、兄の妻"
        />
      </label>

      <label>
        生年（任意）
        <input
          data-testid="edit-person-birth-year"
          value={form.birthYear}
          onChange={(event) => updateField("birthYear", event.target.value)}
          placeholder="例: 1954"
        />
      </label>

      <label>
        出生地（任意）
        <input
          data-testid="edit-person-birthplace"
          value={form.birthplace}
          onChange={(event) => updateField("birthplace", event.target.value)}
          placeholder="例: 長野県松本市"
        />
      </label>

      <label>
        ひとことメモ
        <textarea
          data-testid="edit-person-note"
          value={form.note}
          onChange={(event) => updateField("note", event.target.value)}
          placeholder="この人について、まず残しておきたいこと"
          rows={4}
        />
      </label>

      <div className="form-actions">
        <button className="plain-button" type="button" onClick={onCancel}>
          キャンセル
        </button>
        <button className="primary-button" type="submit">
          保存
        </button>
      </div>
    </form>
  );
}

function AddPersonDialog({ people, selectedPersonId, onCancel, onSave }) {
  const initialTargetId = getDefaultTargetId(people, selectedPersonId);
  const [form, setForm] = useState({
    name: "",
    realName: "",
    relation: "",
    linkType: "child",
    targetId: initialTargetId,
    note: ""
  });
  const needsTargetPerson = ["spouse", "child", "parent", "targetSibling"].includes(form.linkType);

  function updateField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    const target = people.find((person) => person.id === form.targetId) ?? null;
    const relation = form.relation.trim() || name;
    const connection = buildConnectionFields(form.linkType, target, people);

    onSave({
      name,
      realName: form.realName.trim(),
      relation,
      ...connection,
      note: form.note.trim()
    });
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <form className="dialog-card" onSubmit={handleSubmit} aria-label="人物追加フォーム">
        <div className="section-heading">
          <div>
            <p className="kicker">new person</p>
            <h2>人を追加</h2>
          </div>
        </div>

        <label>
          四角の大きな表示
          <input
            data-testid="person-name"
            autoFocus
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="例: 兄の妻、三男、孫 3"
          />
        </label>

        <label>
          名前
          <input
            data-testid="person-real-name"
            value={form.realName}
            onChange={(event) => updateField("realName", event.target.value)}
            placeholder="例: 山田 花子（空欄でもOK）"
          />
          <span className="field-help">四角の下の段に出ます。あとから編集できます。</span>
        </label>

        <label>
          どこに足しますか
          <select
            data-testid="person-link-type"
            value={form.linkType}
            onChange={(event) => updateField("linkType", event.target.value)}
          >
            <option value="spouse">選んだ人の配偶者として足す</option>
            <option value="child">選んだ人の子どもとして足す</option>
            <option value="parent">選んだ人の親として上に足す</option>
            <option value="targetSibling">選んだ人の兄弟姉妹として足す</option>
            <option value="sibling">私のきょうだいとして足す</option>
            <option value="other">その他の人として足す</option>
          </select>
        </label>

        {needsTargetPerson ? (
          <label>
            誰につなげますか
            <select
              data-testid="person-target"
              value={form.targetId}
              onChange={(event) => updateField("targetId", event.target.value)}
            >
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}（{person.relation || person.position}）
                </option>
              ))}
            </select>
            <span className="field-help">
              例: 夫の父を足す時は「選んだ人の親」と「夫」を選びます。兄弟姉妹を足す時は、その人を選びます。
            </span>
          </label>
        ) : null}

        <label>
          続柄・呼び方
          <input
            data-testid="person-relation"
            value={form.relation}
            onChange={(event) => updateField("relation", event.target.value)}
            placeholder="例: 兄の妻、三男、孫"
          />
        </label>

        <label>
          ひとことメモ
          <textarea
            data-testid="person-note"
            value={form.note}
            onChange={(event) => updateField("note", event.target.value)}
            placeholder="この人について、まず残しておきたいこと"
            rows={4}
          />
        </label>

        <div className="form-actions">
          <button className="plain-button" type="button" onClick={onCancel}>
            キャンセル
          </button>
          <button className="primary-button" type="submit">
            保存
          </button>
        </div>
      </form>
    </div>
  );
}

function buildConnectionFields(linkType, target, people) {
  if (linkType === "spouse" && target) {
    return {
      branch: target.branch || "私",
      position: getSpousePosition(target),
      parentId: "",
      spouseOfId: target.id,
      parentOfId: ""
    };
  }

  if (linkType === "child" && target) {
    return {
      branch: target.branch || "私",
      position: getChildPosition(target),
      parentId: target.id,
      spouseOfId: "",
      parentOfId: ""
    };
  }

  if (linkType === "parent" && target) {
    return {
      branch: getParentBranch(target),
      position: getParentPosition(target),
      parentId: "",
      spouseOfId: "",
      parentOfId: target.id
    };
  }

  if (linkType === "targetSibling" && target) {
    return {
      branch: isPartnerLike(target) ? "配偶者側" : target.branch || "私",
      position: getSiblingPosition(target),
      parentId: getSiblingParentId(target, people),
      spouseOfId: "",
      parentOfId: ""
    };
  }

  if (linkType === "sibling") {
    return {
      branch: "私",
      position: "きょうだい",
      parentId: "parents",
      spouseOfId: "",
      parentOfId: ""
    };
  }

  return {
    branch: "その他",
    position: "友人・知人",
    parentId: "",
    spouseOfId: "",
    parentOfId: ""
  };
}

function getSpousePosition(target) {
  if (target.position === "私") return "配偶者";
  if (target.position === "子ども") return "子どもの配偶者";
  if (target.position === "きょうだい") return "きょうだいの配偶者";
  return "配偶者";
}

function getChildPosition(parent) {
  if (parent.position === "子ども" || parent.position === "子どもの配偶者") return "孫";
  if (parent.position === "私" || parent.position === "配偶者") return "子ども";
  return "子ども";
}

function getSiblingPosition(target) {
  if (target.position === "私" || target.position === "きょうだい" || target.parentId === "parents") {
    return "きょうだい";
  }

  if (isPartnerLike(target) || target.parentId?.startsWith("parents-of-")) return "きょうだい";

  if (target.parentId) return target.position || "子ども";

  return "友人・知人";
}

function getSiblingParentId(target, people) {
  if (target.position === "私" || target.id === "me" || target.position === "きょうだい" || target.parentId === "parents") {
    return "parents";
  }

  if (target.parentId) return target.parentId;

  if (isPartnerLike(target) && hasRecordedParents(target, people)) {
    return getSyntheticParentGroupId(target);
  }

  if (target.parentId?.startsWith("parents-of-")) return target.parentId;

  return "";
}

function isPartnerLike(target) {
  return target.position === "配偶者" || target.spouseOfId === "me" || target.relation === "夫" || target.relation === "妻";
}

function hasRecordedParents(target, people) {
  return people.some((person) => person.parentOfId === target.id);
}

function getSyntheticParentGroupId(target) {
  return `parents-of-${target.id}`;
}

function getParentBranch(target) {
  if (target.position === "配偶者" || target.spouseOfId === "me") return "配偶者側";
  return target.branch || "私";
}

function getParentPosition(target) {
  if (target.position === "子ども" || target.position === "子どもの配偶者") return "親世代";
  return "親世代";
}

function AddStoryForm({ onCancel, onSave }) {
  const [form, setForm] = useState({
    title: "",
    text: ""
  });

  function updateField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const title = form.title.trim();
    const text = form.text.trim();
    if (!title) return;

    onSave({
      title,
      text
    });
  }

  return (
    <form className="story-form" onSubmit={handleSubmit} aria-label="項目を追加するフォーム">
      <label>
        新しい項目名
        <input
          data-testid="story-title"
          value={form.title}
          onChange={(event) => updateField("title", event.target.value)}
          placeholder="例: 料理の思い出、旅行の話"
        />
        <span className="field-help">標準の4項目に入りきらない時だけ、新しい項目を追加します。</span>
      </label>

      <label>
        最初に書くこと
        <textarea
          data-testid="story-text"
          value={form.text}
          onChange={(event) => updateField("text", event.target.value)}
          placeholder="あとから同じ項目に続きを書き足せます。"
          rows={6}
        />
      </label>

      <div className="form-actions">
        <button className="plain-button" type="button" onClick={onCancel}>
          キャンセル
        </button>
        <button className="primary-button" type="submit">
          項目を追加
        </button>
      </div>
    </form>
  );
}

export default App;
