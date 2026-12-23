# Endocrinologie en France : manquements potentiels et errance médicale

Recherches préliminaires, 23 décembre 2026. **Contenu créé dans l'arbre le même jour** : catégorie 557, decks 558 à 562, cartes vérifiées
face aux sources. En cas de différence, les cartes font foi : elles sont plus à jour que ce document.

## L'objectif

1. **Repérer les manquements potentiels** de l'endocrinologie en France : textes incomplets, textes mal appliqués, absence
   de texte (section 1).
2. **Qualifier l'errance** qui peut en découler (section 2).
3. **Identifier les publics non reconnus** comme relevant de l'endocrinologie (section 3).

## Réponses courtes

**Des manquements ?** Oui, plusieurs sont documentés. Les plus nets : l'hypothyroïdie centrale exclue de la recommandation
de 2022, le déficit de conversion T4/T3 jamais nommé, et le suivi fondé surtout sur la TSH.

**De l'errance ?** Elle est mesurée pour l'insuffisance surrénale, dans une étude allemande : 20 % des patients ont attendu plus de cinq
ans, et 68 % ont d'abord reçu un faux diagnostic. En France, un quart des patients atteints
d'une maladie endocrinienne rare mettait plus de 8,5 ans à atteindre un centre expert (2022).

**Des publics non reconnus ?** Oui, probablement : des maladies hormonales établies touchent des patients suivis ailleurs,
par exemple après un traumatisme crânien ou sous opioïdes.

**Ce qui manque :** la preuve du lien de cause à effet entre un manquement français précis et l'errance. Le document parle donc
de manquements *potentiels*, et dit pour chacun ce qui est établi.

## Comment lire ce document

| marque | sens |
|---|---|
| *(lu)* | passages lus dans le texte d'origine |
| *(presse)* | article de presse |
| *(extrait)* | connu seulement par un résumé de moteur de recherche : à vérifier avant d'en faire une carte |
| **Analyse** | raisonnement de ce document, absent des sources |

Les PDF sont dans `work/endocrino/` (non commité), dont le Code de la santé publique complet, modifié au
20 décembre 2026.

## 1. Ce que disent les directives

### Hypothyroïdie : recommandation de la HAS, décembre 2022 ([texte][has]) *(lu)*

| situation | ce que dit le texte | qui peut rester sans réponse |
|---|---|---|
| symptômes, TSH normale | « Il n'y a pas lieu de pousser les investigations » ; nouveau dosage si les symptômes apparaissent ou s'aggravent | une hypothyroïdie centrale non soupçonnée : la TSH peut y être normale |
| hypothyroïdie centrale | hors du champ du texte ; doser TSH et T4 libre d'emblée si on la suspecte | les patients dont le seul signe est banal, comme la fatigue |
| symptômes persistants malgré une TSH et une T4 libre normales | concerne 5 à 10 % des patients traités ; chercher une autre cause, puis association T4 + T3 « exceptionnellement », après avis spécialisé | ceux qui n'ont pas accès à cet avis |
| TSH de 4 à 10, T4 libre normale | envisager un traitement s'il y a des signes cliniques, des anti-TPO, des antécédents cardiovasculaires ou un goitre | peu de monde : le texte est ici assez ouvert |
| TSH supérieure à 10 | traitement recommandé | — |

**L'angle mort le plus net est l'hypothyroïdie centrale.** L'argumentaire de la HAS note que sa propre fiche de
2019 et deux guides étrangers (NICE, Colombie-Britannique) avertissent que la TSH seule ne suffit pas dans ce cas. La
recommandation de 2022 ne reprend pas clairement cet avertissement pour le diagnostic. Elle dit seulement que la TSH
« n'est pas informative » pour le *suivi* de ces patients. Les signes d'alerte qu'elle cite sont surtout
visuels, tumoraux ou hormonaux.

### Ce qui va contre l'hypothèse

- Le texte demande de tenir compte du « ressenti du patient », et de chercher un autre diagnostic quand les
  signes persistent.
- La HAS a été saisie pour le problème **inverse** : la surprescription. Environ 30 % des débuts de traitement
  n'étaient pas précédés d'un dosage de TSH (données 2006-2012).
- L'association T4 + T3 n'a pas démontré sa supériorité **en moyenne**. Cela ne règle pas le cas des patients qui
  convertissent mal la T4 : voir « Le déficit de conversion » ci-dessous.
- Trois représentants de patients siégeaient dans le groupe de travail : Vivre sans thyroïde, l'AFMT et l'UPGCS.
- Entre 4 et 10, la HAS est plus ouverte au traitement que le guide du BMJ (voir `tsh.md`, point 1).
- Dans une [enquête auprès d'endocrinologues][sfe-enquete] (534 réponses sur 2 094), 14,2 % envisagent T4 + T3,
  et une majorité pourrait traiter certains patients à thyroïde normale. La pratique s'écarte donc du texte, dans les
  deux sens. *(résumé lu)*

### Le déficit de conversion de T4 en T3 : un deuxième angle mort

**Le raisonnement.** Environ 80 % de la T3 vient de la conversion de la T4 dans les tissus, par des enzymes, les
désiodases. Si cette conversion est insuffisante, la T4 seule peut laisser des tissus en manque de T3 malgré une TSH
normale. L'hypophyse a sa propre conversion : sa TSH ne renseigne pas forcément sur les autres tissus.

**Ce qui soutient l'objection aux directives :**

- **La notice de Thybon**, la T3 qui remplace Cynomel en France, a pour indication la « faiblesse de conversion T4/T3
  concomitante confirmée ou suspectée », en général avec la T4 ([lettre Sanofi/ANSM][cynomel], *lu*). La recommandation
  de la HAS n'emploie pas le mot « conversion ». Son argumentaire évoque seulement un « polymorphisme génétique »,
  parmi les pistes de recherche.
- Chez des **rats** sans thyroïde, la T4 seule ne normalise pas la T3 dans tous les tissus ; T4 + T3 y parvient
  ([ETA 2012][eta], *lu*) Exceptions importantes : le cortex cérébral et le cervelet gardent une T3 normale.
- Dans une étude de 552 patients, ceux qui portaient deux copies d'une variante du gène DIO2 (16 %) allaient moins bien
  sous T4 et s'amélioraient davantage sous T4 + T3 (même source).
- Les essais mélangent tous les patients. Selon le [guide américain de 2014][ata], trop peu de personnes sans
  thyroïde ont été étudiées pour savoir si elles, en particulier, y gagnent. **Une moyenne nulle peut cacher un
  bénéfice dans un petit groupe.**
- Dans la [méta-analyse de 2021][meta], 43 % des patients préfèrent l'association, 23 % la T4 seule.

**Ce qui la limite :**

- Le lien avec DIO2 est contradictoire *(vérifié le 23 décembre 2026)*. Pour : chez 102 opérés, la T3 baisse chez les
  porteurs de la variante ([Castagna 2017][castagna], *lu*). Contre : aucun lien avec les hormones ni la qualité de vie
  dans une cohorte de 12 625 personnes, dont 364 traitées, ni avec l'effet de la T3 dans l'essai LEVOLIO.
- Dans une petite étude avant et après ablation de la thyroïde, la T3 sanguine moyenne était la même sous T4 seule (ETA).
  Une étude bien plus grande trouve le contraire chez une partie des patients (Gullo, tableau suivant).
- Dans une [autre méta-analyse][akirov], limitée aux essais en aveugle, la préférence (46 %) ne se distingue pas du
  hasard.
- Aucun test de routine validé n'a été trouvé pour identifier les mauvais convertisseurs.

**Conclusion.** Une conversion insuffisante est **mesurée** chez une partie des personnes sans thyroïde (Gullo). Ce qui
manque est un critère validé pour choisir qui traiter, et la confirmation que T4 + T3 les améliore durablement. « Pas de supériorité démontrée » veut dire « non démontré en moyenne », pas « inutile pour
tous ». La HAS laisse une porte ouverte (essai de quelques mois, après avis spécialisé), mais sans nommer ce motif : un
médecin qui s'en tient au texte peut refuser un essai à un patient qui en bénéficierait. **Le risque de privation est donc
plausible ; son ampleur est inconnue** (**Analyse**).

### Les formulations négatives de la HAS, confrontées à des études indépendantes

**Règle suivie.** « Pas recommandé » ou « pas nécessaire » n'est pas une preuve : chaque formule est comparée à des études
que la HAS n'a pas écrites, sans supposer d'avance qu'elle a raison ou tort. Sauf mention contraire, les études
ajoutées ici ont été lues en résumé seulement.

| ce que dit la HAS | ce que disent les études | verdict |
|---|---|---|
| T4 + T3 seulement par exception, supériorité non démontrée | essai en double aveugle, 75 patients : aucune différence en moyenne, mais **le tiers le plus symptomatique sous T4 préfère nettement les traitements contenant de la T3 et s'améliore** ([Shakir 2021][shakir], *lu*) | **trop restrictif, ou au moins incomplet** : le bénéfice possible vise justement les patients concernés. Résultat à confirmer (voir ci-dessous) |
| la cible du traitement est une TSH normale | 1 811 personnes sans thyroïde, TSH normale sous T4 : **15,2 % ont une T3 libre trop basse, 7,2 % une T4 libre trop haute, et 29,6 % un rapport T3/T4 trop bas** ([Gullo 2011][gullo], *lu en entier*). Rapport T3/T4 plus bas de 15 à 20 % sous T4 ([Peterson 2016][peterson]) | **insuffisant** : une TSH normale ne garantit pas des hormones normales. Mais Gullo n'a pas mesuré le bien-être des patients |
| T4 libre non recommandée en routine dans le suivi | mêmes études | **discutable** chez les personnes sans thyroïde. La HAS l'admet si les signes et la biologie ne concordent pas |
| TSH normale : ne pas pousser les investigations | doser d'emblée la T4 libre trouve les hypothyroïdies centrales manquées par la TSH seule, mais elles sont rares : 2 nouveaux cas par an pour 100 000 personnes, et 2 à 4 % seulement des T4 basses en sont ([Evans 2024][evans]) | **défendable en population, risqué pour l'individu** si l'avertissement n'est pas donné |
| pas d'anti-TPO si la TSH est normale | Hashimoto traité, TSH normale, symptômes persistants, anti-TPO au-dessus de 1 000 : l'ablation améliore nettement la fatigue ([Guldvog 2019][guldvog]) | **la règle de la HAS résiste** : une étude de suite ([Hoff 2024][hoff], 154 opérés) montre que le taux d'anticorps ne prédit pas qui ira mieux. Le manque porte sur la réponse aux symptômes, pas sur le dosage. Complications chez 25 % des opérés ; effet placebo non exclu |
| extraits thyroïdiens non recommandés | pas de différence en moyenne, mais 48,6 % les préfèrent ([Hoang 2013][hoang]) | **non tranché** |
| pas de traitement sans confirmation biologique | essai contre placebo chez des patients symptomatiques aux dosages normaux : la T4 ne fait pas mieux ([Pollock 2001][pollock]) | **plutôt confirmé** ; petit essai, 22 patients, T4 seule |
| T3 libre inutile au diagnostic | la T3 reste longtemps normale et baisse dans d'autres maladies (carte 3572 de l'arbre) | **confirmé pour le diagnostic** ; à distinguer du suivi sous T4 |

Les noms Shakir, Gullo, Guldvog, Hoang et Pollock n'apparaissent pas dans l'argumentaire de la HAS, alors que ces études
étaient publiées avant décembre 2022 (recherche par nom, à confirmer).

**Augmenter la T4 ne corrige pas forcément le déséquilibre.** Dans Gullo, le rapport T3/T4 est trop bas chez 37,7 % des
patients aux doses les plus fortes. Les auteurs l'expliquent par la T4 elle-même, qui freine l'enzyme de conversion. Leur
étude est rétrospective et ne prouve pas que T4 + T3 aiderait ces patients : ils le disent eux-mêmes.

**Les limites de Shakir, reconnues par ses auteurs.** Le sous-groupe (environ 25 patients) n'était pas prévu comme critère
principal. Il a été choisi sur ses mauvais scores *sous T4* : une partie de l'amélioration peut être un simple retour vers
la moyenne. L'essai signale une piste sérieuse, il ne la prouve pas.

**Le chaînon manquant.** Il est tentant de relier les deux études : mauvaise conversion, donc symptômes, donc bénéfice de
la T3. Les preuves se contredisent *(vérification du 23 décembre 2026)* :

- pour : chez 108 patients indiens, une T3 plus basse va avec plus de symptômes, mais le lien est faible ([2025][naushad]) ;
- contre : dans Shakir, les patients les plus symptomatiques avaient la même T3 que les autres ;
- contre : chez 141 personnes sans thyroïde, ajouter de la T3 n'a pas amélioré la qualité de vie ([LEVOLIO 2024][levolio],
  *résumé lu*).

Aucun essai trouvé n'a choisi des patients à la fois symptomatiques et à la T3 basse. **Le bénéfice de la T3 chez eux reste donc
plausible, mais non démontré.**

**Des symptômes réels.** En Grande-Bretagne, 34,4 % des patients sous T4 avec une TSH normale étaient en détresse
psychologique, contre 25,6 % des témoins ([Saravanan 2002][saravanan]). Cela montre un écart, pas sa cause.

**Bilan.** Les formules les plus fragiles portent sur le **suivi des patients déjà traités**, surtout sans thyroïde.
Celles qui portent sur le **diagnostic** tiennent mieux. Les formulations sur la grossesse, la fertilité et les personnes
âgées n'ont pas été vérifiées.

### « Surprescription » : et si ces patients avaient besoin d'un traitement ?

La HAS parle de surprescription de **lévothyroxine**, et séparément de dosages de T3 et T4 jugés inutiles. L'hypothèse
inverse est que les médecins traitaient de vrais malades que les directives ne reconnaissaient pas.

| pour l'hypothèse | contre |
|---|---|
| après l'arrêt du traitement, 37 % seulement gardent une thyroïde normale : une partie des patients en a donc un vrai besoin ([Burgos 2021][burgos], preuves faibles) | ces 37 % étaient donc traités sans nécessité au moment de l'arrêt |
| environ 4,7 % des Européens auraient une hypothyroïdie non diagnostiquée, surtout fruste *(extrait)* | aux États-Unis, 30,5 % des débuts de traitement se font avec des dosages normaux, quand le bilan est complet ([Brito 2021][brito], *lu*) |
| le « 30 % sans TSH préalable » montre une absence de dosage, **pas** une absence de besoin | chez les patients aux dosages normaux, la T4 n'a pas fait mieux que le placebo (Pollock) |

**Verdict :** les deux coexistent, certains traités sans besoin et d'autres malades non traités. Le mot
« surprescription » n'est pas prouvé par le chiffre de 30 % que la HAS met en avant, mais l'hypothèse inverse ne l'est
pas non plus. Il faudrait connaître la TSH et les symptômes des patients français au début du traitement.

### Autres maladies

| maladie | constat | source |
|---|---|---|
| insuffisance surrénale | le consensus français reconnaît un diagnostic « souvent fait avec retard » et demande d'y penser devant des signes banals. Ici le texte alerte : le retard viendrait plutôt de son application (**Analyse**) | [SFE, groupe 2][sfe-is] *(lu)* |
| cortisol du matin de 138 à 500 nmol/L | zone grise : test de stimulation nécessaire. Un résultat « dans la norme » n'y exclut pas la maladie | même source *(lu)* |
| diabète de type 1 lent, pris pour un type 2 | la HAS demande d'y penser : moins de 40 ans, pas de surpoids, amaigrissement, forte hyperglycémie d'emblée | [HAS 2025][has-dt2] *(lu)* |
| ovaires polykystiques | recommandation HAS sur le diagnostic programmée en 2026, non trouvée publiée ; errance signalée par un député, sans chiffre | [question 14304][qe-sopk] *(lu)* |
| fatigue chronique (EM/SFC), souvent orientée vers l'endocrinologie | pas de recommandation HAS à jour selon deux députés ; le 15 décembre 2026, le gouvernement renvoie aux travaux de la HAS sur les syndromes post-infectieux | [question 18936][qe-em] *(lu en partie)* |
| T3 (Cynomel) | arrêt au 31 octobre 2025, remplacé par Thybon : 20 µg au lieu de 25 | [lettre Sanofi/ANSM][cynomel] *(lu)* |

**Analyse : quatre mécanismes à ne pas confondre.** (1) Le texte exclut un cas, ou ne le nomme pas. (2) Le texte est bon mais mal
appliqué. (3) Il n'y a pas de texte. (4) Il n'y a pas de traitement qui ait fait ses preuves. Seul le premier
correspond à une errance « encodée dans les directives ».

## 2. Qualifier l'errance

L'**errance diagnostique** est le temps qui sépare les premiers symptômes d'un diagnostic précis. On parle d'**impasse**
quand le diagnostic reste introuvable malgré les examens *(définitions vérifiées)*. Ces deux mots ne suffisent pas à décrire ce que vivent
les patients. Classement proposé (**Analyse**) :

| type | ce qui se passe | exemple |
|---|---|---|
| **1. Retard** | la maladie n'est pas évoquée, car les signes sont banals | insuffisance surrénale |
| **2. Faux diagnostic** | une autre maladie est nommée, souvent psychiatrique ou digestive | insuffisance surrénale prise pour une dépression |
| **3. Fausse clôture** | un examen normal met fin à la recherche alors qu'il n'exclut pas la maladie | TSH normale dans une hypothyroïdie centrale |
| **4. Errance thérapeutique** | le diagnostic est juste, mais le traitement ne suffit pas et la plainte est écartée | symptômes persistants sous T4, TSH normale |
| **5. Errance d'orientation** | aucune spécialité ne se reconnaît compétente | voir section 3 |
| **6. Impasse réelle** | la médecine ne sait pas encore répondre | une partie des cas de fatigue chronique (EM/SFC) |

**La distinction qui compte le plus sépare 3 et 6.** Dans une impasse réelle, on ne sait pas. Dans une fausse clôture, on
pourrait savoir, mais on a cessé de chercher. C'est par là qu'un malade peut être classé à tort « maladie inconnue » ou
« sans cause ».

### Un patient renvoyé d'une spécialité à l'autre : qui n'a pas fait son travail ?

Un ballottage répété est un **signal de défaillance**. Mais voir plusieurs spécialistes n'est pas en soi une errance : ce qui
compte est de savoir si chacun fait avancer la question (**Analyse**).

| situation | où est la défaillance |
|---|---|
| la maladie relève clairement d'une spécialité, qui la refuse ou ne l'évoque pas | **cette spécialité** |
| un spécialiste écarte sa propre piste et s'arrête là, sans adresser le patient ni dire ce qui reste à chercher | **ce médecin** |
| chacun fait sa part, mais personne ne réunit les résultats | **la coordination** |
| aucun texte ne dit qui doit prendre en charge | **l'organisation** : autorités et sociétés savantes |
| chacun a bien cherché, et la maladie reste inconnue | personne : c'est une impasse réelle |

**Le critère utile n'est pas l'origine de la maladie, mais qui sait la traiter.** L'asthme le montre : il a souvent un
mécanisme immunitaire, et le pneumologue est pourtant compétent, y compris pour les traitements qui visent ce mécanisme. Il
y a défaillance si l'asthme reste mal contrôlé et que personne ne cherche pourquoi, ou si une maladie plus générale est
manquée. *(connaissance générale, à vérifier avant d'en faire une carte)*

**La déontologie va dans ce sens.** Le médecin doit faire appel, s'il y a lieu, à des « tiers compétents » (R. 4127-32) et
s'aider de « concours appropriés » pour le diagnostic (R. 4127-33) *(lus)*. Dire « ce n'est pas de mon ressort » sans
orienter le patient paraît donc difficile à justifier (**Analyse**, pas un avis juridique).

### L'errance endocrinienne mesurée : l'insuffisance surrénale

[Bleicken 2010][bleicken], 216 patients, Allemagne *(résumé lu)* :

- moins de 30 % des femmes et de 50 % des hommes diagnostiqués dans les six mois ;
- 20 % ont attendu plus de cinq ans ;
- plus de 67 % ont vu au moins trois médecins ;
- **68 % ont d'abord reçu un faux diagnostic**, le plus souvent psychiatrique ou digestif ;
- ceux diagnostiqués en moins de trois mois se portaient ensuite mieux.

Pour les ovaires polykystiques, une [enquête internationale][gibson] auprès de 1 385 femmes trouve plus de deux ans d'attente pour un
tiers d'entre elles, et au moins trois soignants consultés pour 47 % *(résumé lu ; recrutement par des groupes de soutien, donc
sans doute des cas plus difficiles)*.

### En France

[ERRADIAG][erradiag] (2016, 844 répondants) décrit la même chose pour des maladies rares, presque toutes non endocriniennes :
22 % attendent plus de cinq ans, 37 % pensent avoir subi une erreur de diagnostic, et le rapport parle de « psychiatrisation »
des symptômes, surtout chez les femmes et les enfants. 82 % des répondants sont membres d'associations. 

**Des données endocriniennes françaises existent** : la filière FIRENDO (maladies endocriniennes rares) mesure le délai entre les
premiers signes et l'arrivée dans un centre expert. En 2022, la médiane était de 2,2 ans, et un quart des patients avait
attendu plus de 8,5 ans ([Observatoire du diagnostic, 2023][obs5], *lu*). Le délai semble baisser depuis 2020 (3,1 ans), mais sa
mesure est fragile. **Pour les maladies endocriniennes courantes, comme l'hypothyroïdie, rien n'a été trouvé : c'est là que se
situe le manque (Analyse).**

## 3. Les publics non reconnus

### Maladie hormonale établie, patients suivis ailleurs

| public | suivi habituel | ce que montrent les études | ce que disent les textes français |
|---|---|---|---|
| **après un traumatisme crânien** | neurologie, rééducation | fréquence très discutée : 33 % dans une synthèse ([2024][tbi]), mais 5 % dans une étude aux tests plus stricts, plus d'un an après ([Kokshoorn 2011][kok]) *(lus)* | la SFE demande une recherche systématique de l'insuffisance corticotrope : le texte existe, son application est inconnue |
| **sous opioïdes au long cours** | médecine de la douleur, généraliste | insuffisance surrénale chez 15 % en moyenne, de 6 à 28 % ([synthèse 2020][vries], *lue*). Le chiffre « 10 % diagnostiqués » d'une revue de 2023 est une erreur de citation | cités parmi les causes par le consensus de la SFE ; aucune consigne de dépistage trouvée |
| **après des corticoïdes prolongés** | rhumatologie, pneumologie, généraliste | cause fréquente d'insuffisance surrénale ; la récupération peut prendre des mois *(extrait)* | traité par le consensus de la SFE |
| **ovaires polykystiques** | gynécologie, dermatologie | trouble hormonal *et* métabolique, environ 10 % des femmes | recommandation HAS programmée en 2026 ; prise en charge à 100 % au cas par cas (ALD 31) selon la [réponse ministérielle][sopk2] de décembre 2026 |

### Rattachement discuté

| public | arguments pour l'endocrinologie | prudence |
|---|---|---|
| **EM/SFC** | cortisol un peu bas et T3 basse plus fréquents dans certaines études (déjà traités dans les decks 528 et 529) | anomalies modestes, peut-être des conséquences ; aucune hormone n'a fait ses preuves comme traitement |
| **covid long** | cortisol plus bas dans une étude de 275 personnes ([Nature 2023][covid]), non retrouvé dans une autre en 2025 | résultat à confirmer. Le guide de la HAS prévoit déjà TSH et cortisol dans le bilan de l'asthénie |
| **symptômes d'hypothyroïdie, dosages normaux** | la TSH ne dit pas tout | la T4 n'a pas fait mieux que le placebo dans un petit essai (section 1) |

**Analyse.** Pour le premier groupe, l'argument est solide : la maladie est hormonale, testable et traitable. Pour le second, il
serait juste que l'endocrinologie participe au bilan et à la recherche, mais rien ne prouve qu'elle doive être la discipline
responsable. Mélanger les deux groupes affaiblirait le premier.

**Prudence sur les 33 % :** ce chiffre compte des anomalies de dosage, pas toujours des malades à traiter.

## 4. Ce que dit la loi

Articles du Code de la santé publique *(lus)* :

| article | contenu |
|---|---|
| L. 1110-5 | droit aux soins « les plus appropriés » et aux thérapeutiques « dont l'efficacité est reconnue » |
| L. 1111-2 | droit à l'information, y compris sur les autres solutions possibles |
| R. 4127-8 | le médecin est libre de ses prescriptions, compte tenu des « données acquises de la science » |
| R. 4127-33 | diagnostic élaboré « avec le plus grand soin », en y consacrant le temps nécessaire |
| R. 4127-39 | interdiction de proposer comme salutaire un procédé « insuffisamment éprouvé » |
| L. 1142-1 | hors produit défectueux, responsabilité pour faute ; sinon, solidarité nationale sous conditions de gravité |
| L. 1142-28 | dix ans pour agir, à compter de la consolidation du dommage |

**Une recommandation n'est pas une obligation.** Selon la [MACSF][macsf] *(lu)*, assureur de médecins, elle relève du
« droit souple ». Un médecin peut s'en écarter s'il le justifie. Mais le Conseil d'État reconnaît qu'il court alors
« un risque important ». **Analyse :** la contrainte est réelle sans être juridique, et elle pousse à suivre le
texte même quand il convient mal au patient.

**Une recommandation peut être contestée.** Le Conseil d'État l'a admis en 2011 (Formindep, diabète de type 2 ;
recommandation annulée pour conflits d'intérêts) *(extrait)*. Depuis 2020, il juge sa légalité selon la science
**du jour** ([Dalloz][dalloz]) *(début lu)*.

## 5. Signaux graves et responsabilités

| affaire | lien avec l'endocrinologie | qui a répondu ? |
|---|---|---|
| **Hormone de croissance** contaminée (années 1980) | enfants traités pour un déficit hormonal ; environ 120 morts *(extrait)* | relaxe pénale en 2011. En 2016, la cour retient des « fautes » mais aucune responsabilité civile personnelle ([presse][gh]) |
| **Androcur** et méningiomes | hormone de synthèse, prescrite notamment pour des ovaires polykystiques | laboratoires, médecin et pharmacien condamnés à Poitiers en 2025, appel annoncé par Bayer ([presse][androcur]). Aucune responsabilité de l'État retenue début 2026 ; fonds dédié refusé ([réponse ministérielle][qe-androcur], *lu*) |
| **Levothyrox**, nouvelle formule (2017) | environ 3 millions de patients | Merck condamné au civil (1 000 € par plaignant, pourvoi rejeté en 2022). Au pénal, Merck et l'ANSM sont mis en examen, ce qui n'est pas une condamnation ([presse][levo]) ; suite après mai 2025 non trouvée |

Le Mediator n'est pas repris ici : il est déjà traité dans « Infamous chemicals in medicines and consumer products »
(id 363, carte 2506).

**Ce qu'un rapport officiel reconnaît** *(lu en partie)* :

- [Mission flash de l'Assemblée, 2017][flash], sur le Levothyrox : les signaux n'ont « pas été bien pris en
  compte », et les autorités ne les ont pris au sérieux qu'après les réseaux sociaux et les médias.

**Pour garder la mesure :** l'étude EPI-PHARE de 2019 n'a pas trouvé d'augmentation des problèmes de santé
*graves* après le changement de formule du Levothyrox *(presse)*. Une faute d'information et un médicament
dangereux sont deux choses différentes.

**Analyse : des signaux actuels sans responsable désigné.** Aucun organisme trouvé ne mesure les diagnostics
endocriniens manqués. L'hypothyroïdie centrale est exclue du texte de 2022 sans renvoi vers un autre. Pour l'EM/SFC, les
députés interrogent le gouvernement, qui renvoie à la HAS. Ce sont des lacunes constatées, pas des fautes établies.

## 6. Cancer et ablation de la thyroïde : une focalisation excessive ?

**Un excès documenté :**

- Le CIRC estime que 70 à 80 % des cancers de la thyroïde diagnostiqués en France de 2003 à 2007 étaient des
  surdiagnostics : de petits cancers papillaires qui, le plus souvent, n'auraient pas évolué. *(extrait)*
- Environ 10 000 nouveaux cas et 400 décès par an. *(extrait, chiffres anciens)*
- Le rapport entre opérations pour cancer et opérations pour nodule bénin varie de 0,1 à 2,6 selon les régions ;
  23 % des nodules bénins ont été traités par ablation totale, donc avec un traitement à vie (argumentaire de la HAS,
  *lu*).

**Le paradoxe : beaucoup de chirurgie, peu de suivi spécialisé.** Parmi les opérés pour nodule ou goitre, 54 % n'avaient
pas vu d'endocrinologue dans l'année précédente, et 63 % n'en ont pas vu dans l'année suivante (même source, *lu*).

**Une correction en cours :** 48 000 interventions en 2012, 42 000 en 2016, environ 24 000 en 2021 *(extrait ;
comptages peut-être différents)*. La HAS (2021) et la SFE (2022) recommandent la désescalade.

**Aux dépens des autres maladies ? Non démontré.** Il faudrait comparer les budgets, la recherche ou le temps de
consultation par maladie ; rien de tel n'a été trouvé. La SFE a aussi publié des consensus sur l'insuffisance
surrénale, l'hyperaldostéronisme et le syndrome de Cushing. **Analyse :** un nodule se voit et se compte, une
fatigue non. Le système répond peut-être mieux à ce qui se voit à l'image, sans que ce soit une volonté.

## 7. Proposition pour l'arbre

### Emplacement

Une catégorie en français, « Endocrinologie en France : manquements et errance ». « Health and personal care » (id 355) est plein. Je
regrouperais donc « Human body » (id 510) et « International units » (id 539) sous une nouvelle catégorie,
« Body and medicine », qui accueillerait aussi celle-ci.

### Decks

| deck | cartes | contenu | solidité |
|---|---|---|---|
| **A. Qualifier l'errance médicale** | 10 | les six types, errance et impasse, fausse clôture, à qui revient la défaillance, chiffres sur l'insuffisance surrénale | bonne ; classement propre à ce document |
| **B. Hypothyroïdie : les angles morts des directives françaises** | 12 | hypothyroïdie centrale exclue, conversion non nommée, TSH normale avec T3 basse, Hashimoto et anticorps, « surprescription » | bonne |
| **C. T4 seule ou T4 + T3 : lire les preuves** | 10 | moyenne et sous-groupes, essais pour et contre, retour vers la moyenne, indication de Thybon | bonne ; sous-groupes à confirmer |
| **D. Insuffisance surrénale et hypophysaire : les cas manqués** | 10 | signes banals, faux diagnostics, zone grise du cortisol, traumatisme crânien, opioïdes, corticoïdes | bonne ; données surtout étrangères |
| **E. Aux frontières de l'endocrinologie : qui prend en charge ?** | 8 | ovaires polykystiques, EM/SFC, covid long, rattachement établi ou discuté | moyenne |

**Mis de côté** : droit (section 4), affaires judiciaires (section 5), cancer de la thyroïde (section 6).

### Déjà dans l'arbre, à ne pas refaire

| sujet | cartes existantes |
|---|---|
| rôle des désiodases, origine de la T3 | 3566, 3565 (deck 505) |
| T3 peu utile au diagnostic | 3572 (deck 505) |
| pourquoi traiter par T4 plutôt que par T3 | 3562 (deck 504) |
| TSH en premier, définition de l'hypothyroïdie fruste | 3510, 3511 (deck 495) |
| T4 basse avec une TSH normale ou basse, types d'hypothyroïdie | 3512 (deck 495), 3585 (deck 508) |
| fatigue malgré une TSH normale sous T4 | 3771 (deck 534), 3815 (deck 528) |

Les nouveaux decks supposent ces bases connues, avec un lien vers elles, et ne gardent que ce qui est nouveau : les textes
français, les chiffres des études et la lecture critique des preuves. 

### Exemples de cartes

- **A.** *Quelle différence entre une impasse diagnostique et une « fausse clôture » ?* → Dans l'impasse, on a cherché et on ne
  sait pas ; dans la fausse clôture, un examen normal a fait cesser une recherche qui pouvait aboutir.
- **A.** *Un spécialiste écarte sa propre piste. Que doit-il encore au patient ?* → Dire ce qui est exclu et ce qui ne l'est
  pas, et l'orienter vers un confrère compétent s'il y a lieu.
- **B.** *Selon la HAS (2022), que faire si la TSH est normale chez une personne qui a des symptômes évocateurs
  d'hypothyroïdie ?* → Ne pas pousser les investigations thyroïdiennes ; redoser la TSH si des symptômes
  apparaissent ou s'aggravent.
- **B.** *Chez 1 811 personnes sans thyroïde, à la TSH normale sous T4 seule, quelle part avait une T3 libre trop
  basse ?* → Environ 15 % (Gullo, 2011).
- **C.** *Un traitement n'a pas montré de supériorité en moyenne dans les essais. Pourquoi cela ne prouve-t-il pas qu'il
  est inutile pour tous ?* → Un bénéfice limité à un petit groupe de patients peut être noyé dans la moyenne.
- **C.** *Dans un essai, on choisit après coup les patients qui allaient le plus mal sous le traitement A, et on constate
  qu'ils vont mieux sous B. Quel biais faut-il craindre ?* → Le retour vers la moyenne : des scores très mauvais
  tendent à s'améliorer d'eux-mêmes à la mesure suivante.
- **D.** *Dans une étude allemande de 216 patients, quelle part des insuffisances surrénales avait d'abord reçu un faux
  diagnostic ?* → Environ deux tiers (68 %), surtout psychiatrique ou digestif.
- **B.** *La recommandation de la HAS de 2022 sur l'hypothyroïdie couvre-t-elle l'hypothyroïdie centrale ?* → Non : elle
  l'exclut de son champ, et demande seulement de doser d'emblée la TSH et la T4 libre quand on la suspecte.

### Règles de rédaction

- Pas de doublon : avant d'écrire une carte, chercher le sujet dans tout l'arbre, y compris dans les decks en anglais, et
  créer un lien plutôt qu'une copie.
- Ne jamais citer une formule négative d'une directive (« pas nécessaire », « non recommandé ») sans l'étude qui la
  soutient ou la contredit.
- Dater chaque recommandation, et dire pour chaque étude combien de patients elle comptait.
- Dire « manquement potentiel » tant que le lien avec l'errance n'est pas démontré, et signaler toute donnée étrangère.
- Marquer presque toutes les cartes « à vérifier », et lier aux decks existants : TSH (495), T4 (504), T3 (505), axe
  HPT (508), fatigue et axe HPT (534).

## 8. Ce qui reste à chercher

1. **Lecture complète** des études connues par leur résumé : Peterson, Guldvog, Evans, Hoang, Burgos, Saravanan.
2. **Hypothyroïdie centrale** : existe-t-il un texte français pour l'adulte, et combien de cas sont manqués ?
3. **Essais plus récents** sur T4 + T3 chez les patients symptomatiques ou à T3 basse : c'est le chaînon manquant.
4. **Formules de la HAS** sur la grossesse, la fertilité et les personnes âgées, non vérifiées.
5. **Associations** : positions écrites de Vivre sans thyroïde, de l'AFMT et de l'association Surrénales.
6. **France** : délais de diagnostic des maladies endocriniennes courantes ; part des traumatisés crâniens réellement dépistés ; TSH et symptômes au
   début du traitement par T4.
7. **Autres publics possibles**, non vérifiés : syndrome de Klinefelter, hyperaldostéronisme chez les hypertendus,
   hypophyse après un accouchement hémorragique (syndrome de Sheehan), hyperparathyroïdie, diabète de type 1 lent.

[has]: https://www.has-sante.fr/upload/docs/application/pdf/2023-03/recommandation_prise_en_charge_des_hypothyroidies_chez_ladulte_mel.pdf
[eta]: https://pmc.ncbi.nlm.nih.gov/articles/PMC3821467/
[ata]: https://pmc.ncbi.nlm.nih.gov/articles/PMC4267409/
[meta]: https://pmc.ncbi.nlm.nih.gov/articles/PMC8917901/
[henn]: https://pmc.ncbi.nlm.nih.gov/articles/PMC5873391/
[akirov]: https://pmc.ncbi.nlm.nih.gov/articles/PMC6667836/
[shakir]: https://pmc.ncbi.nlm.nih.gov/articles/PMC8530721/
[gullo]: https://pmc.ncbi.nlm.nih.gov/articles/PMC3148220/
[peterson]: https://pmc.ncbi.nlm.nih.gov/articles/PMC6287526/
[evans]: https://pubmed.ncbi.nlm.nih.gov/38696519/
[guldvog]: https://pubmed.ncbi.nlm.nih.gov/30856652/
[hoang]: https://pubmed.ncbi.nlm.nih.gov/23539727/
[pollock]: https://pmc.ncbi.nlm.nih.gov/articles/PMC58535/
[saravanan]: https://pubmed.ncbi.nlm.nih.gov/12390330/
[burgos]: https://pmc.ncbi.nlm.nih.gov/articles/PMC8110016/
[sfe-enquete]: https://www.em-consulte.com/es/article/1501292/real-life-practice-of-thyroid-hormone-use-in-hypot
[sfe-is]: https://www.sfendocrino.org/_images/mediatheque/articles/pdf/recommandations/Insuffisances%20surrenales/groupe2_diagnostic_is.pdf
[has-dt2]: https://www.has-sante.fr/upload/docs/application/pdf/2025-07/parcours_de_soins_du_patient_adulte_vivant_avec_un_diabete_de_type_2_-_14_messages_cles_pour_ameliorer_votre_pratique.pdf
[qe-sopk]: https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE14304.pdf
[qe-em]: https://questions.assemblee-nationale.fr/q17/17-18936QE.htm
[cynomel]: https://ansm.sante.fr/uploads/2025/09/26/20250926-arret-commercialisation-cynomel-lettre-aux-pds.pdf
[hoff]: https://pmc.ncbi.nlm.nih.gov/articles/PMC11008973/
[naushad]: https://pmc.ncbi.nlm.nih.gov/articles/PMC11867773/
[levolio]: https://doi.org/10.1093/ejendo/lvad172
[castagna]: https://academic.oup.com/jcem/article/102/5/1623/2966904
[brito]: https://pmc.ncbi.nlm.nih.gov/articles/PMC8218227/
[bleicken]: https://pubmed.ncbi.nlm.nih.gov/20400889/
[gibson]: https://pmc.ncbi.nlm.nih.gov/articles/PMC6283441/
[kok]: https://scholarlypublications.universiteitleiden.nl/handle/1887/18194
[vries]: https://pmc.ncbi.nlm.nih.gov/articles/PMC7054712/
[tbi]: https://pmc.ncbi.nlm.nih.gov/articles/PMC11554839/
[covid]: https://pmc.ncbi.nlm.nih.gov/articles/PMC10620090/
[sopk2]: https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE13937.pdf
[obs5]: https://sante.gouv.fr/sites/sante-gouv/files/2026-10/5ieme_journee_observatoire_du_diagnostic_20231017_maj_v2.pdf
[erradiag]: https://alliance-maladies-rares.org/wp-content/uploads/2020/05/Erradiag-l-errance-diagnostic-dans-les-maladies-rares1.pdf
[macsf]: https://www.macsf.fr/responsabilite-professionnelle/cadre-juridique/recommandations-bonne-pratique-has
[dalloz]: https://www.dalloz-actualite.fr/flash/demande-de-modification-d-une-recommandation-de-haute-autorite-de-sante
[gh]: https://www.pourquoidocteur.fr/Articles/Question-d-actu/13870-Hormone-de-croissance-les-deux-medecins-mis-hors-de-cause
[androcur]: https://www.radiolac.ch/sante/androcur-et-meningiome-bayer-sandoz-viatris-condamnes-en-france/
[qe-androcur]: https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE10492.pdf
[levo]: https://france3-regions.franceinfo.fr/provence-alpes-cote-d-azur/bouches-du-rhone/aix-en-provence/levothtyrox-retour-en-8-actes-sur-cette-affaire-opposant-plusieurs-milliers-de-patients-au-laboratoire-allemand-merck-3150245.html
[flash]: https://www2.assemblee-nationale.fr/static/15/commissions/CAffSoc/Mission-flash_crise_du_Levothyrox_20171031.pdf
