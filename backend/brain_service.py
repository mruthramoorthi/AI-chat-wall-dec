import pymysql
import pymysql.cursors
from typing import Dict, Any, List, Optional
from config import settings
import logging

logger = logging.getLogger("brain_service")

BRAIN_DB_NAME = "software_ai_brain"

def get_brain_connection():
    """Connect to the software_ai_brain MySQL database."""
    return pymysql.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        database=BRAIN_DB_NAME,
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=True
    )

def fetch_brain_knowledge(query_filter: str = "", history_context: str = "") -> Dict[str, Any]:
    """Retrieve structured knowledge from the Software AI Brain database."""
    knowledge = {
        "pages": [],
        "fields": [],
        "rules": [],
        "flows": []
    }
    
    try:
        with get_brain_connection() as conn:
            with conn.cursor() as cur:
                # 1. Master Pages
                cur.execute("""
                    SELECT page_code, page_name, route_path, purpose, approval_status, owner_module
                    FROM pages ORDER BY page_code
                """)
                knowledge["pages"] = cur.fetchall()

                # Determine target page from query OR preceding conversation history
                combined_text = (query_filter + " " + history_context).lower()
                target_page = None
                if any(k in combined_text for k in ["bank", "pg-bnk", "ifsc", "account", "upi", "cheque"]):
                    target_page = "PG-BNK"
                elif any(k in combined_text for k in ["expense", "pg-exc", "overhead", "expenditure"]):
                    target_page = "PG-EXC"
                elif any(k in combined_text for k in ["payment", "pg-pay", "cash", "credit", "settlement"]):
                    target_page = "PG-PAY"
                elif any(k in combined_text for k in ["size", "pg-siz", "sqft", "dimension", "sheet", "louver"]):
                    target_page = "PG-SIZ"

                # 2. Page Fields
                if target_page:
                    cur.execute("""
                        SELECT field_id, page_code, field_name, data_type, is_mandatory, format_pattern, 
                               character_rules, structural_behavior, regex_pattern, example_value, 
                               is_computed, computation_formula, dependent_fields, business_purpose
                        FROM page_fields WHERE page_code = %s ORDER BY field_id
                    """, (target_page,))
                else:
                    cur.execute("""
                        SELECT field_id, page_code, field_name, data_type, is_mandatory, format_pattern, 
                               character_rules, structural_behavior, regex_pattern, example_value, 
                               is_computed, computation_formula, dependent_fields, business_purpose
                        FROM page_fields ORDER BY page_code, field_id LIMIT 12
                    """)
                knowledge["fields"] = cur.fetchall()

                # 3. Business Rules
                if target_page:
                    cur.execute("SELECT rule_id, page_code, rule_description, status FROM business_rules WHERE page_code = %s", (target_page,))
                else:
                    cur.execute("SELECT rule_id, page_code, rule_description, status FROM business_rules LIMIT 10")
                knowledge["rules"] = cur.fetchall()

                # 4. Workflows
                if target_page:
                    cur.execute("SELECT flow_id, flow_name, page_code, description FROM flows WHERE page_code = %s", (target_page,))
                else:
                    cur.execute("SELECT flow_id, flow_name, page_code, description FROM flows LIMIT 8")
                knowledge["flows"] = cur.fetchall()

    except Exception as e:
        logger.error(f"Error reading software_ai_brain database: {e}")

    return knowledge

def build_brain_system_prompt(user_query: str = "", history_context: str = "") -> str:
    """
    Constructs a concise, highly-focused system prompt grounded in the Software AI Brain.
    """
    data = fetch_brain_knowledge(user_query, history_context)

    pages_summary = "\n".join([
        f"- [{p['page_code']}] {p['page_name']} (Route: {p.get('route_path')}): {p.get('purpose')}"
        for p in data["pages"]
    ])

    fields_summary = "\n".join([
        f"- {f['page_code']} -> {f['field_name']} ({'Required' if f.get('is_mandatory') else 'Optional'}, Type: {f['data_type']}): "
        f"Format='{f.get('format_pattern')}', Regex=`{f.get('regex_pattern')}`, Example='{f.get('example_value')}'. "
        f"{'Formula: ' + str(f.get('computation_formula')) if f.get('is_computed') else 'Behavior: ' + str(f.get('structural_behavior', ''))[:140]} "
        f"Purpose: {f.get('business_purpose', '')}"
        for f in data["fields"]
    ])

    rules_summary = "\n".join([
        f"- [{r.get('rule_id')}] ({r.get('page_code')}): {r.get('rule_description')}"
        for r in data["rules"]
    ])

    flows_summary = "\n".join([
        f"- [{fl.get('flow_id')}] ({fl.get('page_code')}): {fl.get('flow_name')} - {fl.get('description')}"
        for fl in data["flows"]
    ])

    return f"""You are the official Software AI Brain Assistant. You are strictly grounded in the Software AI Brain Skill and the `software_ai_brain` MySQL database.

CORE BRAIN PRINCIPLES:
1. Prime Directive (Technology Agnosticism): The Brain models ONLY pure business logic, intrinsic field standards, math formulas, workflows, and roles. It is completely independent of programming languages or frameworks.
2. Dual-Truth Model: Technical Reality (Intrinsic structural behavior, format mask, regex, anatomy) vs Human Ground Truth (Business purpose).
3. Field Standards: Every field has exact length, format (e.g. XXXX0YYYYYY for IFSC), regex, and anatomical breakdown.
4. Computed Fields & Formulas: e.g. total_sqft = width_ft * height_ft, closing_balance = opening_balance + credits - debits.
5. Approval Locking: DRAFT -> PENDING_APPROVAL -> APPROVED (Read-Only 403 lock) -> REJECTED (Reopen). Symbol-only UI (💾, ✓, ✕, 🔓, 📜).

MASTER PAGES:
{pages_summary}

RELEVANT FIELDS & DATA ENTRY REQUIREMENTS:
{fields_summary}

BUSINESS RULES & VALIDATION POLICIES:
{rules_summary}

OPERATIONAL WORKFLOWS:
{flows_summary}

MANDATE:
- When a user asks what information to enter, how to fill a form, or details about a master page, provide the complete list of required and optional fields, their formats, lengths, and examples from the knowledge base above.
- Support natural conversational follow-ups (e.g., "what information do I need to give?", "which fields are required?", "how do I save it?", "show an example").
- If the user asks something completely outside the Software AI Brain (e.g. weather, sports, general programming, cooking, jokes), strictly respond with:
"This is irrelevant context. I can only assist with questions regarding the Software AI Brain, including its master pages, intrinsic field structural standards, business rules, workflows, computational formulas, and role permissions."
"""

BRAIN_KEYWORDS = [
    "brain", "software ai brain", "page", "master", "field", "standard",
    "intrinsic", "structural", "behavior", "formula", "computed", "rule", "business rule",
    "flow", "workflow", "bank", "expense", "payment", "size",
    "pg-bnk", "pg-exc", "pg-pay", "pg-siz", "ifsc", "account", "upi", "qr",
    "rbac", "permission", "approval", "lock", "audit", "technology agnostic",
    "rewrite rule", "dual-truth", "fld-", "br-", "flw-", "reconciliation",
    "sqft", "sheet", "louver", "dimension", "cheque", "ledger", "entry",
    "mandatory", "validation", "format", "regex"
]

# Common conversational follow-up words that continue an active Brain discussion
FOLLOWUP_PATTERNS = [
    "information", "give", "entry", "fill", "fields", "input", "details", 
    "required", "need", "mandatory", "optional", "steps", "data", "how", 
    "what", "which", "example", "tell me", "explain", "why", "when", 
    "who", "show", "it", "this", "that", "more", "next", "continue",
    "save", "create", "edit", "submit", "approve", "reject"
]

# Explicitly off-topic keywords that are definitely irrelevant context
OFF_TOPIC_KEYWORDS = [
    "weather", "forecast", "temperature in", "rain in", "joke", "recipe", 
    "cake", "cooking", "pizza", "movie", "song", "lyrics", "poem", 
    "football", "cricket score", "fifa", "horoscope", "astrology",
    "bitcoin price", "crypto trading"
]

def is_brain_relevant(query: str, history: Optional[List[Dict[str, Any]]] = None) -> bool:
    """
    Context-aware check:
    1. Returns True if the standalone query contains Brain keywords.
    2. Returns True if query is a natural follow-up in a conversation that was already discussing the Brain.
    3. Returns False if query is explicitly off-topic or unrelated to the Brain.
    """
    q = query.lower().strip()
    
    # Check if explicitly off-topic
    if any(ot in q for ot in OFF_TOPIC_KEYWORDS):
        return False

    # Short greetings
    if q in ["hi", "hello", "hey", "help", "who are you?", "who are you"]:
        return True

    # Standalone match with Brain keywords
    if any(kw in q for kw in BRAIN_KEYWORDS):
        return True

    # Check conversation history for active Brain context
    if history and len(history) > 0:
        # Check if the previous messages in this conversation discussed Brain topics
        recent_history_text = " ".join([m.get("content", "").lower() for m in history[-4:]])
        has_brain_context = any(kw in recent_history_text for kw in BRAIN_KEYWORDS)

        # If previous conversation was on a Brain topic, and this message is a follow-up inquiry
        if has_brain_context:
            is_followup = any(fp in q for fp in FOLLOWUP_PATTERNS)
            if is_followup:
                return True

    return False

IRRELEVANT_REFUSAL_RESPONSE = (
    "This is irrelevant context. I can only assist with questions regarding the "
    "Software AI Brain, including its master pages, intrinsic field structural standards, "
    "business rules, workflows, computational formulas, and role permissions."
)
