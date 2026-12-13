
"""
AI Early-Warning Agent
----------------------

Pipeline:
1. Rules: Determine alert outcome using fixed rules.
2. Prompt: Build a constrained prompt using verified zone data.
3. LLM: Generate explanations using Groq.
4. Fallback: Return predefined templates if Groq fails.

The LLM never determines alert levels or dispatch decisions.
"""

import os
import logging

from dotenv import load_dotenv
from groq import Groq

# Load environment variables from .env
load_dotenv()

# Logging configuration
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# --------------------------------------------------
# 1. CONFIGURATION
# --------------------------------------------------

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv(
    "GROQ_MODEL",
    "openai/gpt-oss-120b"
)


# --------------------------------------------------
# 2. FIXED ALERT RULES
# --------------------------------------------------

RULES = {
    "low": "No alert required. Continue routine monitoring.",

    "moderate": "Advisory: increase monitoring frequency for this zone.",

    "high": "Warning: duty-officer review required.",

    "very_high": (
        "Warning: immediate duty-officer review required. "
        "Escalation decisions rest with authorized personnel."
    )
}


# --------------------------------------------------
# 3. PREPAREDNESS CHECKLISTS
# --------------------------------------------------

CHECKLISTS = {
    "low": [
        "Continue routine monitoring",
        "Keep contact lists up to date",
        "Confirm equipment inspection dates"
    ],

    "moderate": [
        "Increase monitoring frequency",
        "Confirm patrol schedules",
        "Check radios and spare batteries",
        "Review access-road status"
    ],

    "high": [
        "Ask the duty officer to review conditions",
        "Confirm response-team availability",
        "Check vehicles, water and pumps",
        "Test communication equipment",
        "Review access roads and evacuation arrangements"
    ],

    "very_high": [
        "Alert the duty officer immediately through the official channel",
        "Verify any fire observations before escalating",
        "Confirm crew, engine and tanker availability",
        "Check medical-support readiness",
        "Review evacuation arrangements with the responsible authority",
        "Test primary and backup communication channels"
    ]
}


# --------------------------------------------------
# 4. TASK INSTRUCTIONS
# --------------------------------------------------

TASK_INSTRUCTIONS = {
    "explain_risk": (
        "Explain in plain language why this zone has "
        "this risk category using only the provided weather data."
    ),

    "early_warning": (
        "Draft a short early-warning message for the duty officer. "
        "Mention that authorized review is required before use."
    ),

    "factors": (
        "List environmental factors in the provided data "
        "that are associated with higher fire risk."
    ),

    "checklist": (
        "Write a preparedness checklist appropriate "
        "for this risk category."
    ),

    "summary": (
        "Summarize the risk conditions across all zones "
        "in one short paragraph."
    ),

    "resource_readiness": (
        "List resource-readiness checks covering crews, "
        "vehicles, water, radios and medical support."
    ),

    "custom": (
        "Answer the officer's question using only the "
        "provided data. If the data does not answer it, say so."
    )
}


# --------------------------------------------------
# 5. SYSTEM PROMPT
# --------------------------------------------------

SYSTEM_PROMPT = """
You are an AI assistant supporting wildfire preparedness
for a college prototype.

Your responsibilities:
- Explain wildfire risk categories.
- Explain environmental and weather conditions.
- Draft early-warning messages.
- Generate preparedness checklists.
- Summarize zone conditions.

IMPORTANT SAFETY RULES:

1. Never determine or modify alert levels.
2. Never make dispatch decisions.
3. Never invent weather measurements or incidents.
4. Use only the verified information provided.
5. Alert decisions are determined by fixed backend rules.
6. Never claim that emergency services have been dispatched.
7. Early-warning messages require authorized officer review.

Keep responses under 180 words.
Use simple, professional language.
Use plain text.
Use bullet points where appropriate.
Do not use markdown headings.
"""


# --------------------------------------------------
# 6. WEATHER RISK FACTORS
# --------------------------------------------------

def _flags(weather):

    flags = []

    if weather["temp"] >= 28:
        flags.append(
            f"High temperature ({weather['temp']} °C)"
        )

    if weather["rh"] <= 30:
        flags.append(
            f"Low relative humidity ({weather['rh']}%)"
        )

    if weather["wind"] >= 5:
        flags.append(
            f"Stronger wind ({weather['wind']} km/h)"
        )

    if weather["rain"] == 0:
        flags.append(
            "No recent rainfall recorded"
        )

    return flags


# --------------------------------------------------
# 7. TEMPLATE FALLBACK
# --------------------------------------------------

def template(task, zone, zones):

    label = zone["risk"].replace("_", " ")

    flags = _flags(zone["weather"])

    flag_lines = "\n".join(
        f"- {item}" for item in flags
    ) or "- No single weather factor stands out."

    checklist = CHECKLISTS[zone["risk"]]

    if task == "explain_risk":

        return {
            "content": (
                f"{zone['name']} is in the {label} category.\n\n"
                f"Weather factors associated with higher fire risk:\n"
                f"{flag_lines}"
            ),
            "checklist": []
        }

    elif task == "early_warning":

        return {
            "content": (
                f"EARLY-WARNING DRAFT\n"
                f"Zone: {zone['name']}\n"
                f"Category: {label}\n"
                f"Rule outcome: {RULES[zone['risk']]}\n\n"
                "Requires review by an authorized officer before use."
            ),
            "checklist": []
        }

    elif task == "factors":

        return {
            "content": (
                f"Environmental factors for {zone['name']}:\n"
                f"{flag_lines}"
            ),
            "checklist": []
        }

    elif task == "checklist":

        return {
            "content": (
                f"Preparedness checklist for {zone['name']} ({label}):\n"
                + "\n".join(f"- {item}" for item in checklist)
            ),
            "checklist": checklist
        }

    elif task == "summary":

        counts = {}

        for z in zones:
            counts[z["risk"]] = counts.get(z["risk"], 0) + 1

        line = ", ".join(
            f"{counts.get(k, 0)} {k.replace('_', ' ')}"
            for k in RULES
        )

        return {
            "content": f"Summary of {len(zones)} zones: {line}.",
            "checklist": []
        }

    elif task == "resource_readiness":

        content = [
            "- Confirm crews and engines assigned to the zone",
            "- Check water supply points and tanker availability",
            "- Verify radio coverage and spare batteries",
            "- Confirm ambulance and hospital contacts"
        ]

        return {
            "content": "\n".join(content),
            "checklist": [item[2:] for item in content]
        }

    return {
        "content": "A free-text answer needs the Groq LLM.",
        "checklist": []
    }


# --------------------------------------------------
# 8. GROQ LLM INTEGRATION
# --------------------------------------------------

def _llm(task, zone, zones, question=None):

    if not GROQ_API_KEY:

        logger.warning(
            "GROQ_API_KEY not found. Using template fallback."
        )

        return None

    try:

        logger.info("Connecting to Groq API...")
        logger.info("Using Groq model: %s", GROQ_MODEL)

        # Initialize Groq client
        client = Groq(
            api_key=GROQ_API_KEY,
            timeout=30.0,
            max_retries=1
        )

        # Prepare zone information
        all_zones = "; ".join(
            f"{z['name']}: {z['risk']}"
            for z in zones
        )

        # Build user prompt
        user_prompt = f"""
Task:
{TASK_INSTRUCTIONS[task]}

Zone:
{zone['name']}

Risk Category:
{zone['risk']}

Fixed Alert Rule:
{RULES[zone['risk']]}

Weather Information:
{zone['weather']}

Environmental Risk Factors:
{_flags(zone['weather'])}

All Monitored Zones:
{all_zones}

Officer Question:
{question if question else "No additional question."}

Remember:
The risk category and alert rule are fixed.
Do not modify alert decisions.
Use only the supplied data.
"""

        # Send request to Groq
        completion = client.chat.completions.create(

            model=GROQ_MODEL,

            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT
                },
                {
                    "role": "user",
                    "content": user_prompt
                }
            ],

            temperature=0.2,

            max_tokens=500
        )

        # Extract generated response
        response = completion.choices[0].message.content

        if not response or not response.strip():

            logger.warning("Groq returned an empty response.")

            return None

        response = response.strip()

        logger.info("Groq response generated successfully.")

        # Extract checklist items
        checklist = []

        if task in ("checklist", "resource_readiness"):

            checklist = [
                line[2:].strip()
                for line in response.splitlines()
                if line.strip().startswith("- ")
            ]

        return {
            "content": response,
            "checklist": checklist,
            "model": GROQ_MODEL
        }

    except Exception:

        logger.exception(
            "Groq API request failed. Switching to template fallback."
        )

        return None


# --------------------------------------------------
# 9. MAIN GENERATION FUNCTION
# --------------------------------------------------

def generate(task, zone, zones, question=None):

    # Validate task
    if task not in TASK_INSTRUCTIONS:

        raise ValueError(
            f"Unsupported AI task: {task}"
        )

    # Validate risk category
    if zone["risk"] not in RULES:

        raise ValueError(
            f"Invalid risk category: {zone['risk']}"
        )

    # First attempt Groq LLM
    result = _llm(
        task=task,
        zone=zone,
        zones=zones,
        question=question
    )

    # Return AI-generated response
    if result:

        return {
            **result,
            "generated_by": "groq",
            "alert_rule": RULES[zone["risk"]]
        }

    # Fallback to predefined templates
    fallback = template(
        task=task,
        zone=zone,
        zones=zones
    )

    return {
        **fallback,
        "generated_by": "template",
        "alert_rule": RULES[zone["risk"]]
    }
