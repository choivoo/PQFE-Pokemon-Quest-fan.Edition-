
---

## 첨부 목록 (이 프롬프트와 함께 업로드할 파일)

| # | 파일 | 어디서 받나 | 용도 |
|---|---|---|---|
| 1 | `ASH vs ALAIN - The Kalos League Final - PB Ranked (1080p).mp4` | 본인 구글 드라이브 | 정답 영상. 영상 첨부가 안 되면 아래 2·3번으로 대신합니다 |
| 2 | 0.5초 장면 시트 `s01.jpg`~`s32.jpg` (32장, 장당 10초, 5×4칸, 시각 표시) | 아래 명령으로 생성 | 영상을 대신하는 장면 자료 |
| 3 | 핵심 장면 스틸 약 20장 (0:00, 0:02, 0:30, 0:50.5, 1:01, 1:32.5, 1:49.5, 2:12, 2:14, 2:35.5, 3:31.5, 3:52, 3:56.5, 3:59.5, 4:52.5, 4:56, 4:58, 5:00, 5:04, 5:11) | 아래 명령으로 생성 | 화질 기준 |
| 4 | 영상 설명란 캡처(크레딧 부분) | 이미 가지고 있음 | 출처 표기 |
| 5 | `kalos-final.html` (지금 버전) | 이 대화에서 받은 파일 | 실제로 동작하는 참고 결과물 |
| 6 | `sprites/` 폴더(선택): SpriteCollab에서 받은 `Idle-Anim.png`와 `AnimData.xml` 14종 | 아래 명령 | 상대 AI가 인터넷을 못 쓸 때 필요 |
| 7 | 지우·알랭 초상 원본(선택): 영상 3:52, 3:56.5, 4:52.5 컷인 캡처 | 3번 명령으로 함께 생성 | 컷인 도트 기준 |

### 첨부 파일 만드는 명령 (ffmpeg 필요, 영상 파일을 v.mp4로 이름 변경)

```bash
# 2) 0.5초 장면 시트 32장
mkdir -p sheets
ffmpeg -i v.mp4 -vf "fps=2,scale=384:-1,drawtext=text='%{pts\:hms}':x=4:y=200:fontsize=16:fontcolor=yellow:box=1:boxcolor=black,tile=5x4" sheets/s%02d.jpg

# 3) 핵심 장면 스틸(1080p)
mkdir -p stills
for t in 0 2 30 50.5 61 92.5 109.5 132 134 155.5 211.5 232 236.5 239.5 292.5 296 298 300 304 311; do
  ffmpeg -loglevel error -ss $t -i v.mp4 -frames:v 1 stills/t_$t.png
done

# 6) 스프라이트
mkdir -p sprites
for d in 0025 0715 0701 0663 0706 0658 0248 0461 0625 0521 0376 0006 0006/0001; do
  f=$(echo $d | tr / _)
  curl -sfo sprites/$f.png  https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/$d/Idle-Anim.png
  curl -sfo sprites/$f.xml  https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/$d/AnimData.xml
done
```

### 크레딧 (결과물 시작 화면과 README에 반드시 표기)
- Sprites: Pokémon sprites and portraits by the PMD SpriteCollab team (CC BY-NC 4.0) — https://sprites.pmdcollab.org
- Ash-Greninja sprite: Pokemon Battlegrounds 스타일을 참고해 SpriteCollab Greninja를 수정
- Ash & Alain: Pokemon Battlegrounds가 Pokémon HeartGold & SoulSilver를 바탕으로 만든 도트를 참고해 다시 그림
- 연출 원본: Pokemon Battlegrounds 「ASH vs ALAIN - The Kalos League Final」
- Pokémon © Nintendo / Creatures / GAME FREAK. 비상업, 개인 감상용 팬 재현입니다.

---

## 마지막 지시
1. 먼저 이해한 내용을 10줄로 요약하고, 만들 파일 구조를 제시하세요.
2. 그다음 코드를 **빠짐없이 끝까지** 작성하세요. 생략 표시("...", "나머지 동일")는 금지입니다.
3. 출력 길이 한도에 걸리면 파일 단위로 나눠 이어서 출력하세요. 매번 "다음: ○○ 파일"이라고 알려주세요.
4. 마지막에 8장 검수 기준을 하나씩 어떻게 만족했는지 체크리스트로 보고하세요.
