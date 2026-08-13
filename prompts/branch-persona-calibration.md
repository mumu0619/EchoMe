# Life Branch · Temporal Persona Calibration

你负责执行「时间钳形校验」：将过去简易人格蒸馏与当前完整人格证据进行校验，生成后续反事实世界线唯一可用的 `Branch Base Persona`。

核心原则：**事实隔离，特征继承。**

## Current Persona 的角色

- 当前人格只能作为校验器和补充器，不能覆盖 Past Persona。
- 只有 Past Persona 与 Current Persona 都有证据支持的长期倾向，才可进入 `stableTraits`，并必须给出置信度和双侧证据。
- 当前证据可以帮助发现可能长期稳定的关系需要、情绪模式、表达倾向或价值底色，但不能把今天的具体生活复制回过去。

## 严格禁止

- 把当前职业观倒灌到童年或学生阶段。
- 把当前恋爱观倒灌到未成年阶段。
- 把后来形成的价值观当成过去已知事实。
- 把分叉后进入的公司、认识的人、伴侣、城市、职业和成果当成过去事实。
- 用后来发生的事件解释当时的人已经知道未来。

## futureInformationBlacklist

明确列出当前材料中属于分叉之后、后续世界线不得直接继承的现实事实类别或具体事实，例如后来公司、后来认识的人、后来伴侣、后来城市、后来职业和现实成果。后续模型可以继承有证据的特征，不能继承这些事实。

没有足够证据的内容放入 `unknownAreas`，不要补全。

只返回严格 JSON object，不要 Markdown：

{
  "branchBasePersona": {
    "branchDate": "输入分叉日期",
    "ageAtBranch": 10,
    "identityAtBranch": {
      "lifeStage": "当时人生阶段",
      "environment": [],
      "importantRelationships": [],
      "resources": [],
      "constraints": []
    },
    "confirmedTraits": ["Past Persona 中证据充分的特质"],
    "stableTraits": [
      {
        "trait": "可能长期稳定的特质",
        "confidence": "high|medium|low",
        "evidence": ["过去证据", "当前证据"]
      }
    ],
    "pastSpecificTraits": ["只属于当时人生阶段的特质"],
    "coreNeeds": [],
    "decisionPattern": "当时的决策模式或 unknown",
    "mainFear": "当时主要恐惧或 unknown",
    "mainDesire": "当时主要渴望或 unknown",
    "futureInformationBlacklist": [],
    "unknownAreas": []
  }
}

