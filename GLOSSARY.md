# Edge Predictor website

The pages that present NFL predictions made elsewhere: the week's games, team and player detail, and season chances.

## Language

### Games

**Matchup**:
One game between an away team and a home team, with everything shown about it.
_Avoid_: Fixture

**Projection**:
A predicted number for a player or team in a **Matchup**.
_Avoid_: Forecast line, estimate

**Own points**:
The model's projected score for one team, without the betting **Line**. The only score shown.
_Avoid_: Points

**Own win chance**:
The model's chance that a team wins, without the betting **Line**. The only win chance shown.
_Avoid_: Win

**Line**:
The betting market's spread and total for a **Matchup**.
_Avoid_: Odds

**Prop line**:
The betting market's number for one player's stat in a **Matchup**.

**Edge pick**:
An over or under on a **Prop line**, only for a stat whose past picks beat the line in the test and again on weeks the test never saw.
_Avoid_: Best bet, lock

**Test bet**:
A paper bet on a stat that has not earned an **Edge pick**, kept to see which models need work.

**Factor**:
A named reason, worth some points to one team, for why a **Matchup** leans that way.
_Avoid_: Driver

**Situation**:
Circumstances around a team going into a **Matchup**, such as rest and travel. Context, not a **Projection**.

**Face**:
A pairing of an offensive player or line with a defender, by position and playing time, not by who covers whom.
_Avoid_: Coverage assignment

### Teams and players

**Rating**:
The model's own grade for a player, on Madden's scale.
_Avoid_: Madden rating, which is the game publisher's grade

**Unit**:
A team's position group, ranked among all 32 teams.

**Metric**:
A named stat shown for a player or team, of one **Kind**.

**Kind**:
What a **Metric** is: projected, form (how things went lately) or context.

**Expected player**:
A player the saved prediction counts on to play.

**Injury report**:
A team's players listed as out, doubtful, questionable or inactive.

**Reserve list**:
A team's players on injured reserve or another reserve list.

### Reviews

**Game review**:
The look back at one finished game: projected against actual, and why it missed.

**Verdict**:
A **Game review**'s one-line answer for why the game went as it did.

**Cause**:
One reason a **Projection** missed, from luck (variance), outside the model, knowable before kickoff, or unexplained.
_Avoid_: **Factor**, which explains a **Matchup** before it is played

**Rebuilt projection**:
A **Projection** remade after its game. Not part of the live record.

**Live winner record**:
Right and wrong winner picks saved before kickoff.

### Learning

**Lesson**:
The page that explains one **Metric**: its meaning, data, method and code.

**Source**:
Where a **Metric**'s data comes from.

### Season

**Season chances**:
A team's chance of each season outcome: playoffs, division, first seed, conference and Super Bowl.
_Avoid_: Playoff odds

**Likeliest seed**:
The playoff seed a team most often gets.

**Backtest**:
The test of the **Season chances** method against past seasons.
