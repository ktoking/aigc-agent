# Segment 01｜窗边的美式 · 视频 API 记录

- Story `long-time-no-see`，Episode `EP001_the-summer`，Segment `segment_01_00-15s`
- 视频状态 `NOT_RUN`，4K 首尾帧已通过本地组包预检。
- [导演提示词](director-promt.txt)
- [参考图1 · 首帧](frames/first-frame.png) 锁定起画、站位和视线。
- [参考图2 · 尾帧](frames/last-frame.png) 锁定收束姿势和焦点。
- 可能的输出为 `output/api-submit.json`、`output/api-result.json` 和 `output/video.mp4`。

| 参数 | 值 |
| --- | --- |
| model | doubao-seedance-2-0-mini-260615 |
| duration | 15 |
| ratio | 9:16 |
| resolution | 720p |
| generate_audio | true |
| return_last_frame | true |

可从仓库根目录用以下命令复查输入。

```bash
python3 scripts/ark_video.py submit \
  --segment "stories/long-time-no-see/episodes/EP001_the-summer/segment_01_00-15s" \
  --episode "EP001_the-summer" --model doubao-seedance-2-0-mini-260615 \
  --duration 15 --ratio 9:16 --resolution 720p --generate-audio \
  --require-images --dry-run
```

## 单段复核

先确认 窗边的美式 的动作和桥接位置。若眼高或脸部漂移，校正首尾图后只重试本段。若出现台词错人或口型错位，优先确认哪句需要画内同期，按同一时码补录或重试偏差镜头。闪回素材和画面内文字按[本段故事板](storyboard.md)的点位后期合成。

## 提交与返回

暂无记录。
