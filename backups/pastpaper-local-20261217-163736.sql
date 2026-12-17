--
-- PostgreSQL database dump
--

\restrict BugBKKFGVaKw7OsqNSwqSsWezci66ezfsjZJN21UPp5Ump8OQYnnh1b0gCgGfHG

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: Difficulty; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Difficulty" AS ENUM (
    'EASY',
    'MEDIUM',
    'HARD'
);


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'TEACHER'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: GeneratedPaper; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."GeneratedPaper" (
    id text NOT NULL,
    title text NOT NULL,
    "subjectId" text NOT NULL,
    "createdBy" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "totalMarks" integer DEFAULT 0 NOT NULL,
    "durationMinutes" integer,
    "instructionsEn" text,
    "instructionsTa" text,
    language text DEFAULT 'both'::text NOT NULL,
    "numberingMode" text DEFAULT 'auto'::text NOT NULL
);


--
-- Name: GeneratedPaperQuestion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."GeneratedPaperQuestion" (
    id text NOT NULL,
    "generatedPaperId" text NOT NULL,
    "sectionId" text,
    "questionId" text NOT NULL,
    "orderNo" integer NOT NULL,
    "marksOverride" integer,
    "snapshotJson" jsonb NOT NULL
);


--
-- Name: GeneratedPaperSection; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."GeneratedPaperSection" (
    id text NOT NULL,
    "generatedPaperId" text NOT NULL,
    title text NOT NULL,
    "order" integer NOT NULL
);


--
-- Name: McqOption; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."McqOption" (
    id text NOT NULL,
    "questionId" text NOT NULL,
    label text NOT NULL,
    "isCorrect" boolean DEFAULT false NOT NULL,
    "order" integer NOT NULL
);


--
-- Name: McqOptionTranslation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."McqOptionTranslation" (
    id text NOT NULL,
    "mcqOptionId" text NOT NULL,
    language text NOT NULL,
    "optionText" text NOT NULL
);


--
-- Name: Paper; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Paper" (
    id text NOT NULL,
    "subjectId" text NOT NULL,
    year integer NOT NULL,
    term text NOT NULL,
    "paperName" text NOT NULL,
    "modelType" text,
    language text,
    "createdBy" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Question; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Question" (
    id text NOT NULL,
    "paperId" text NOT NULL,
    "questionNo" text NOT NULL,
    "questionTypeId" text NOT NULL,
    difficulty public."Difficulty" DEFAULT 'MEDIUM'::public."Difficulty" NOT NULL,
    marks integer NOT NULL,
    "createdBy" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "deletedAt" timestamp(3) without time zone
);


--
-- Name: QuestionImage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."QuestionImage" (
    id text NOT NULL,
    "questionId" text NOT NULL,
    "imageUrl" text NOT NULL,
    caption text,
    language text,
    "order" integer DEFAULT 0 NOT NULL
);


--
-- Name: QuestionTag; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."QuestionTag" (
    "questionId" text NOT NULL,
    tag text NOT NULL
);


--
-- Name: QuestionTopic; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."QuestionTopic" (
    "questionId" text NOT NULL,
    "topicId" text NOT NULL
);


--
-- Name: QuestionTranslation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."QuestionTranslation" (
    id text NOT NULL,
    "questionId" text NOT NULL,
    language text NOT NULL,
    "questionText" text NOT NULL,
    explanation text
);


--
-- Name: QuestionType; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."QuestionType" (
    id text NOT NULL,
    name text NOT NULL,
    "isMcq" boolean DEFAULT false NOT NULL,
    "createdBy" text
);


--
-- Name: StructuredPart; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."StructuredPart" (
    id text NOT NULL,
    "questionId" text NOT NULL,
    "partLabel" text NOT NULL,
    marks integer NOT NULL,
    "order" integer NOT NULL
);


--
-- Name: StructuredPartAnswer; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."StructuredPartAnswer" (
    id text NOT NULL,
    "structuredPartId" text NOT NULL,
    language text NOT NULL,
    "answerText" text NOT NULL,
    marks integer
);


--
-- Name: StructuredPartTranslation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."StructuredPartTranslation" (
    id text NOT NULL,
    "structuredPartId" text NOT NULL,
    language text NOT NULL,
    "partText" text NOT NULL
);


--
-- Name: Subject; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Subject" (
    id text NOT NULL,
    "nameEn" text NOT NULL,
    "nameTa" text,
    code text NOT NULL
);


--
-- Name: Topic; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Topic" (
    id text NOT NULL,
    "subjectId" text NOT NULL,
    "nameEn" text NOT NULL,
    "nameTa" text,
    "parentTopicId" text
);


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    role public."Role" DEFAULT 'TEACHER'::public."Role" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Data for Name: GeneratedPaper; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."GeneratedPaper" (id, title, "subjectId", "createdBy", "createdAt", "totalMarks", "durationMinutes", "instructionsEn", "instructionsTa", language, "numberingMode") FROM stdin;
cmxrfqyv6000pvn5k91et4wgo	model exam	cmxrffkef0000vn5k5wvr9ube	cmxr658y10000vnfs3vfvwzw9	2026-12-17 10:47:46.434	1	120	\N	\N	both	auto
\.


--
-- Data for Name: GeneratedPaperQuestion; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."GeneratedPaperQuestion" (id, "generatedPaperId", "sectionId", "questionId", "orderNo", "marksOverride", "snapshotJson") FROM stdin;
cmxrfqyvg000rvn5k7l79ka9g	cmxrfqyv6000pvn5k91et4wgo	cmxrfqyv6000qvn5kdk9pa7f5	cmxrfq4i90006vn5krj5ja71d	1	\N	{"tags": [], "marks": 1, "images": [], "topics": [], "difficulty": "MEDIUM", "mcqOptions": [{"text": {"en": "provide informations to managers", "ta": "மேலாளர்களுக்குத் தகவல்களை வழங்கவும்"}, "label": "A", "order": 0, "isCorrect": false}, {"text": {"en": "provide informations to internal stake holders", "ta": "உள் பங்குதாரர்களுக்குத் தகவல்களை வழங்கவும்"}, "label": "B", "order": 1, "isCorrect": false}, {"text": {"en": "provide informations to investers", "ta": "முதலீட்டாளர்களுக்குத் தகவல்களை வழங்கவும்"}, "label": "C", "order": 2, "isCorrect": false}, {"text": {"en": "provide informations to external stake holders", "ta": "வெளிப்புற பங்குதாரர்களுக்குத் தகவல்களை வழங்கவும்"}, "label": "D", "order": 3, "isCorrect": true}, {"text": {"en": "provide informations to owner", "ta": "உரிமையாளருக்குத் தகவல்களை வழங்கவும்"}, "label": "E", "order": 4, "isCorrect": false}], "questionId": "cmxrfq4i90006vn5krj5ja71d", "questionNo": "1", "questionType": {"id": "cmxr659110019vnfs710ssf9j", "name": "MCQ", "isMcq": true}, "translations": {"en": {"explanation": null, "questionText": "which of the following statements best described the primary purpose of financial accounting in a firm?"}, "ta": {"explanation": null, "questionText": "ஒரு நிறுவனத்தில் நிதி கணக்கியலின் முதன்மை நோக்கத்தை பின்வரும் கூற்றுகளில் எது மிகச் சரியாக விவரிக்கிறது?"}}, "structuredParts": []}
\.


--
-- Data for Name: GeneratedPaperSection; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."GeneratedPaperSection" (id, "generatedPaperId", title, "order") FROM stdin;
cmxrfqyv6000qvn5kdk9pa7f5	cmxrfqyv6000pvn5k91et4wgo	Section A	1
\.


--
-- Data for Name: McqOption; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."McqOption" (id, "questionId", label, "isCorrect", "order") FROM stdin;
cmxrfq4i90009vn5kvkaud7sw	cmxrfq4i90006vn5krj5ja71d	A	f	0
cmxrfq4i9000cvn5k0oroxytw	cmxrfq4i90006vn5krj5ja71d	B	f	1
cmxrfq4i9000fvn5kvsonztgt	cmxrfq4i90006vn5krj5ja71d	C	f	2
cmxrfq4i9000ivn5ktvrnalww	cmxrfq4i90006vn5krj5ja71d	D	t	3
cmxrfq4i9000lvn5kq22cj5wq	cmxrfq4i90006vn5krj5ja71d	E	f	4
\.


--
-- Data for Name: McqOptionTranslation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."McqOptionTranslation" (id, "mcqOptionId", language, "optionText") FROM stdin;
cmxrfq4i9000avn5khyjt0iev	cmxrfq4i90009vn5kvkaud7sw	en	provide informations to managers
cmxrfq4i9000bvn5kuy4c1pdi	cmxrfq4i90009vn5kvkaud7sw	ta	மேலாளர்களுக்குத் தகவல்களை வழங்கவும்
cmxrfq4i9000dvn5k2mp0cxq4	cmxrfq4i9000cvn5k0oroxytw	en	provide informations to internal stake holders
cmxrfq4i9000evn5kts7p5l2r	cmxrfq4i9000cvn5k0oroxytw	ta	உள் பங்குதாரர்களுக்குத் தகவல்களை வழங்கவும்
cmxrfq4i9000gvn5kz2zk5fe9	cmxrfq4i9000fvn5kvsonztgt	en	provide informations to investers
cmxrfq4i9000hvn5kt5zi9qq1	cmxrfq4i9000fvn5kvsonztgt	ta	முதலீட்டாளர்களுக்குத் தகவல்களை வழங்கவும்
cmxrfq4i9000jvn5k9r0dhx3m	cmxrfq4i9000ivn5ktvrnalww	en	provide informations to external stake holders
cmxrfq4i9000kvn5kcyl51ru3	cmxrfq4i9000ivn5ktvrnalww	ta	வெளிப்புற பங்குதாரர்களுக்குத் தகவல்களை வழங்கவும்
cmxrfq4i9000mvn5k53ljp76r	cmxrfq4i9000lvn5kq22cj5wq	en	provide informations to owner
cmxrfq4i9000nvn5klekajb7w	cmxrfq4i9000lvn5kq22cj5wq	ta	உரிமையாளருக்குத் தகவல்களை வழங்கவும்
\.


--
-- Data for Name: Paper; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Paper" (id, "subjectId", year, term, "paperName", "modelType", language, "createdBy", "createdAt") FROM stdin;
cmxrfix900004vn5kuyp8f4ki	cmxrffkef0000vn5k5wvr9ube	2026	Uncategorized	2026 advanced level	Past	English + Tamil	cmxr658y10000vnfs3vfvwzw9	2026-12-17 10:41:31.093
\.


--
-- Data for Name: Question; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Question" (id, "paperId", "questionNo", "questionTypeId", difficulty, marks, "createdBy", "createdAt", "updatedAt", "deletedAt") FROM stdin;
cmxrfq4i90006vn5krj5ja71d	cmxrfix900004vn5kuyp8f4ki	1	cmxr659110019vnfs710ssf9j	MEDIUM	1	cmxr658y10000vnfs3vfvwzw9	2026-12-17 10:47:07.089	2026-12-17 10:47:07.089	\N
\.


--
-- Data for Name: QuestionImage; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."QuestionImage" (id, "questionId", "imageUrl", caption, language, "order") FROM stdin;
\.


--
-- Data for Name: QuestionTag; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."QuestionTag" ("questionId", tag) FROM stdin;
\.


--
-- Data for Name: QuestionTopic; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."QuestionTopic" ("questionId", "topicId") FROM stdin;
\.


--
-- Data for Name: QuestionTranslation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."QuestionTranslation" (id, "questionId", language, "questionText", explanation) FROM stdin;
cmxrfq4i90007vn5k451zv61t	cmxrfq4i90006vn5krj5ja71d	en	which of the following statements best described the primary purpose of financial accounting in a firm?	\N
cmxrfq4i90008vn5ki6ervoyr	cmxrfq4i90006vn5krj5ja71d	ta	ஒரு நிறுவனத்தில் நிதி கணக்கியலின் முதன்மை நோக்கத்தை பின்வரும் கூற்றுகளில் எது மிகச் சரியாக விவரிக்கிறது?	\N
\.


--
-- Data for Name: QuestionType; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."QuestionType" (id, name, "isMcq", "createdBy") FROM stdin;
cmxr659110019vnfs710ssf9j	MCQ	t	cmxr658y10000vnfs3vfvwzw9
cmxr65915001avnfsrqoelehe	Structured	f	cmxr658y10000vnfs3vfvwzw9
cmxr65918001bvnfsah45rmsm	Essay	f	cmxr658y10000vnfs3vfvwzw9
\.


--
-- Data for Name: StructuredPart; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."StructuredPart" (id, "questionId", "partLabel", marks, "order") FROM stdin;
\.


--
-- Data for Name: StructuredPartAnswer; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."StructuredPartAnswer" (id, "structuredPartId", language, "answerText", marks) FROM stdin;
\.


--
-- Data for Name: StructuredPartTranslation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."StructuredPartTranslation" (id, "structuredPartId", language, "partText") FROM stdin;
\.


--
-- Data for Name: Subject; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Subject" (id, "nameEn", "nameTa", code) FROM stdin;
cmxrffkef0000vn5k5wvr9ube	accounting	கணக்கீடு	ACC
\.


--
-- Data for Name: Topic; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Topic" (id, "subjectId", "nameEn", "nameTa", "parentTopicId") FROM stdin;
cmxrfh1ob0002vn5kd0tth45c	cmxrffkef0000vn5k5wvr9ube	Basic notes	அடிப்படை குறிப்பு	\N
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."User" (id, name, email, "passwordHash", role, "createdAt") FROM stdin;
cmxr658y10000vnfs3vfvwzw9	Admin Teacher	admin@pastpaper.lk	$2b$12$n6J3Dtk0wEVsrosvsRJwPeJvyPnVdaEn71LLifZfUaG8JlsNwGvO.	ADMIN	2026-12-17 06:18:56.521
cmxr658yd0001vnfsefupntld	Nimal Teacher	teacher@pastpaper.lk	$2b$12$RPz.FMzjBVGZolKz9DhIK.cS9wZVff1StsuSm4Siu9cM0OoHW7xty	TEACHER	2026-12-17 06:18:56.534
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
ce5f5a7f-318a-452b-aacd-13b6a57abd74	6255a685bb3bab56944eccc085b2aa8ccc9a826e6f9d4a4be5da34925b94e1a7	2026-12-17 11:31:41.927911+05:30	20261217060139_init	\N	\N	2026-12-17 11:31:41.642713+05:30	1
\.


--
-- Name: GeneratedPaperQuestion GeneratedPaperQuestion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaperQuestion"
    ADD CONSTRAINT "GeneratedPaperQuestion_pkey" PRIMARY KEY (id);


--
-- Name: GeneratedPaperSection GeneratedPaperSection_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaperSection"
    ADD CONSTRAINT "GeneratedPaperSection_pkey" PRIMARY KEY (id);


--
-- Name: GeneratedPaper GeneratedPaper_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaper"
    ADD CONSTRAINT "GeneratedPaper_pkey" PRIMARY KEY (id);


--
-- Name: McqOptionTranslation McqOptionTranslation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."McqOptionTranslation"
    ADD CONSTRAINT "McqOptionTranslation_pkey" PRIMARY KEY (id);


--
-- Name: McqOption McqOption_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."McqOption"
    ADD CONSTRAINT "McqOption_pkey" PRIMARY KEY (id);


--
-- Name: Paper Paper_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Paper"
    ADD CONSTRAINT "Paper_pkey" PRIMARY KEY (id);


--
-- Name: QuestionImage QuestionImage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionImage"
    ADD CONSTRAINT "QuestionImage_pkey" PRIMARY KEY (id);


--
-- Name: QuestionTag QuestionTag_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionTag"
    ADD CONSTRAINT "QuestionTag_pkey" PRIMARY KEY ("questionId", tag);


--
-- Name: QuestionTopic QuestionTopic_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionTopic"
    ADD CONSTRAINT "QuestionTopic_pkey" PRIMARY KEY ("questionId", "topicId");


--
-- Name: QuestionTranslation QuestionTranslation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionTranslation"
    ADD CONSTRAINT "QuestionTranslation_pkey" PRIMARY KEY (id);


--
-- Name: QuestionType QuestionType_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionType"
    ADD CONSTRAINT "QuestionType_pkey" PRIMARY KEY (id);


--
-- Name: Question Question_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Question"
    ADD CONSTRAINT "Question_pkey" PRIMARY KEY (id);


--
-- Name: StructuredPartAnswer StructuredPartAnswer_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StructuredPartAnswer"
    ADD CONSTRAINT "StructuredPartAnswer_pkey" PRIMARY KEY (id);


--
-- Name: StructuredPartTranslation StructuredPartTranslation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StructuredPartTranslation"
    ADD CONSTRAINT "StructuredPartTranslation_pkey" PRIMARY KEY (id);


--
-- Name: StructuredPart StructuredPart_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StructuredPart"
    ADD CONSTRAINT "StructuredPart_pkey" PRIMARY KEY (id);


--
-- Name: Subject Subject_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Subject"
    ADD CONSTRAINT "Subject_pkey" PRIMARY KEY (id);


--
-- Name: Topic Topic_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Topic"
    ADD CONSTRAINT "Topic_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: GeneratedPaperQuestion_generatedPaperId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "GeneratedPaperQuestion_generatedPaperId_idx" ON public."GeneratedPaperQuestion" USING btree ("generatedPaperId");


--
-- Name: GeneratedPaperQuestion_questionId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "GeneratedPaperQuestion_questionId_idx" ON public."GeneratedPaperQuestion" USING btree ("questionId");


--
-- Name: GeneratedPaperQuestion_sectionId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "GeneratedPaperQuestion_sectionId_idx" ON public."GeneratedPaperQuestion" USING btree ("sectionId");


--
-- Name: GeneratedPaperSection_generatedPaperId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "GeneratedPaperSection_generatedPaperId_idx" ON public."GeneratedPaperSection" USING btree ("generatedPaperId");


--
-- Name: GeneratedPaper_createdBy_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "GeneratedPaper_createdBy_idx" ON public."GeneratedPaper" USING btree ("createdBy");


--
-- Name: GeneratedPaper_subjectId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "GeneratedPaper_subjectId_idx" ON public."GeneratedPaper" USING btree ("subjectId");


--
-- Name: McqOptionTranslation_mcqOptionId_language_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "McqOptionTranslation_mcqOptionId_language_key" ON public."McqOptionTranslation" USING btree ("mcqOptionId", language);


--
-- Name: Paper_subjectId_year_term_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Paper_subjectId_year_term_idx" ON public."Paper" USING btree ("subjectId", year, term);


--
-- Name: QuestionTag_tag_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "QuestionTag_tag_idx" ON public."QuestionTag" USING btree (tag);


--
-- Name: QuestionTranslation_questionId_language_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "QuestionTranslation_questionId_language_idx" ON public."QuestionTranslation" USING btree ("questionId", language);


--
-- Name: QuestionTranslation_questionId_language_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "QuestionTranslation_questionId_language_key" ON public."QuestionTranslation" USING btree ("questionId", language);


--
-- Name: QuestionType_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "QuestionType_name_key" ON public."QuestionType" USING btree (name);


--
-- Name: Question_deletedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Question_deletedAt_idx" ON public."Question" USING btree ("deletedAt");


--
-- Name: Question_difficulty_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Question_difficulty_idx" ON public."Question" USING btree (difficulty);


--
-- Name: Question_paperId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Question_paperId_idx" ON public."Question" USING btree ("paperId");


--
-- Name: Question_questionTypeId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Question_questionTypeId_idx" ON public."Question" USING btree ("questionTypeId");


--
-- Name: StructuredPartAnswer_structuredPartId_language_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "StructuredPartAnswer_structuredPartId_language_key" ON public."StructuredPartAnswer" USING btree ("structuredPartId", language);


--
-- Name: StructuredPartTranslation_structuredPartId_language_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "StructuredPartTranslation_structuredPartId_language_key" ON public."StructuredPartTranslation" USING btree ("structuredPartId", language);


--
-- Name: Subject_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Subject_code_key" ON public."Subject" USING btree (code);


--
-- Name: Topic_parentTopicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Topic_parentTopicId_idx" ON public."Topic" USING btree ("parentTopicId");


--
-- Name: Topic_subjectId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Topic_subjectId_idx" ON public."Topic" USING btree ("subjectId");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: GeneratedPaperQuestion GeneratedPaperQuestion_generatedPaperId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaperQuestion"
    ADD CONSTRAINT "GeneratedPaperQuestion_generatedPaperId_fkey" FOREIGN KEY ("generatedPaperId") REFERENCES public."GeneratedPaper"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: GeneratedPaperQuestion GeneratedPaperQuestion_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaperQuestion"
    ADD CONSTRAINT "GeneratedPaperQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public."Question"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: GeneratedPaperQuestion GeneratedPaperQuestion_sectionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaperQuestion"
    ADD CONSTRAINT "GeneratedPaperQuestion_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES public."GeneratedPaperSection"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: GeneratedPaperSection GeneratedPaperSection_generatedPaperId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaperSection"
    ADD CONSTRAINT "GeneratedPaperSection_generatedPaperId_fkey" FOREIGN KEY ("generatedPaperId") REFERENCES public."GeneratedPaper"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: GeneratedPaper GeneratedPaper_createdBy_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaper"
    ADD CONSTRAINT "GeneratedPaper_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: GeneratedPaper GeneratedPaper_subjectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."GeneratedPaper"
    ADD CONSTRAINT "GeneratedPaper_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES public."Subject"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: McqOptionTranslation McqOptionTranslation_mcqOptionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."McqOptionTranslation"
    ADD CONSTRAINT "McqOptionTranslation_mcqOptionId_fkey" FOREIGN KEY ("mcqOptionId") REFERENCES public."McqOption"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: McqOption McqOption_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."McqOption"
    ADD CONSTRAINT "McqOption_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public."Question"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Paper Paper_createdBy_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Paper"
    ADD CONSTRAINT "Paper_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Paper Paper_subjectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Paper"
    ADD CONSTRAINT "Paper_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES public."Subject"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: QuestionImage QuestionImage_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionImage"
    ADD CONSTRAINT "QuestionImage_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public."Question"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: QuestionTag QuestionTag_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionTag"
    ADD CONSTRAINT "QuestionTag_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public."Question"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: QuestionTopic QuestionTopic_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionTopic"
    ADD CONSTRAINT "QuestionTopic_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public."Question"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: QuestionTopic QuestionTopic_topicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionTopic"
    ADD CONSTRAINT "QuestionTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES public."Topic"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: QuestionTranslation QuestionTranslation_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuestionTranslation"
    ADD CONSTRAINT "QuestionTranslation_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public."Question"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Question Question_createdBy_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Question"
    ADD CONSTRAINT "Question_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Question Question_paperId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Question"
    ADD CONSTRAINT "Question_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES public."Paper"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Question Question_questionTypeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Question"
    ADD CONSTRAINT "Question_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES public."QuestionType"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: StructuredPartAnswer StructuredPartAnswer_structuredPartId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StructuredPartAnswer"
    ADD CONSTRAINT "StructuredPartAnswer_structuredPartId_fkey" FOREIGN KEY ("structuredPartId") REFERENCES public."StructuredPart"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StructuredPartTranslation StructuredPartTranslation_structuredPartId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StructuredPartTranslation"
    ADD CONSTRAINT "StructuredPartTranslation_structuredPartId_fkey" FOREIGN KEY ("structuredPartId") REFERENCES public."StructuredPart"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StructuredPart StructuredPart_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StructuredPart"
    ADD CONSTRAINT "StructuredPart_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public."Question"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Topic Topic_parentTopicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Topic"
    ADD CONSTRAINT "Topic_parentTopicId_fkey" FOREIGN KEY ("parentTopicId") REFERENCES public."Topic"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Topic Topic_subjectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Topic"
    ADD CONSTRAINT "Topic_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES public."Subject"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict BugBKKFGVaKw7OsqNSwqSsWezci66ezfsjZJN21UPp5Ump8OQYnnh1b0gCgGfHG

