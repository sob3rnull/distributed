import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
    tcPr.append(tcMar)

def add_styled_heading(doc, text, level):
    h = doc.add_heading(text, level=level)
    run = h.runs[0]
    if level == 1:
        run.font.size = Pt(18)
        run.font.bold = True
        run.font.color.rgb = RGBColor(30, 41, 59) # Slate 800
        pPr = h._p.get_or_add_pPr()
        pBdr = parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="12" w:space="4" w:color="4F46E5"/></w:pBdr>')
        pPr.append(pBdr)
    elif level == 2:
        run.font.size = Pt(14)
        run.font.bold = True
        run.font.color.rgb = RGBColor(79, 70, 229) # Indigo 600
    elif level == 3:
        run.font.size = Pt(12)
        run.font.bold = True
        run.font.color.rgb = RGBColor(15, 23, 42)
    return h

def add_code_block(doc, code_text):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = table.cell(0, 0)
    set_cell_background(cell, "F1F5F9")
    set_cell_margins(cell, top=140, bottom=140, left=200, right=200)
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run(code_text)
    run.font.name = 'Consolas'
    run.font.size = Pt(9.5)
    run.font.color.rgb = RGBColor(30, 41, 59)
    doc.add_paragraph() # spacing

def add_callout(doc, text, title="NOTE:", bg_hex="EEF2FF", border_hex="6366F1"):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = table.cell(0, 0)
    set_cell_background(cell, bg_hex)
    set_cell_margins(cell, top=140, bottom=140, left=200, right=200)
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    t_run = p.add_run(f"{title} ")
    t_run.font.bold = True
    t_run.font.size = Pt(10)
    t_run.font.color.rgb = RGBColor(79, 70, 229)
    run = p.add_run(text)
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor(30, 41, 59)
    doc.add_paragraph()

def generate_system_explanation():
    doc = Document()
    
    # Page setup
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    # Document Header / Title
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(10)
    title_p.paragraph_format.space_after = Pt(2)
    t_run = title_p.add_run("Modern Distributed Auction & Bidding System")
    t_run.font.size = Pt(24)
    t_run.font.bold = True
    t_run.font.color.rgb = RGBColor(30, 27, 75) # Indigo 950

    sub_p = doc.add_paragraph()
    sub_p.paragraph_format.space_after = Pt(18)
    s_run = sub_p.add_run("Comprehensive Technical Architecture, Distributed Design, & Algorithms Report")
    s_run.font.size = Pt(13)
    s_run.font.color.rgb = RGBColor(100, 116, 139)

    add_callout(doc, "This document provides an in-depth explanation of the modernized Distributed Auction System built using React 18, FastAPI, MongoDB, gRPC HTTP/2, PySpark, and Docker containerization.", "ARCHITECTURE REPORT:")

    # 1. Executive Summary
    add_styled_heading(doc, "1. Executive Summary & Architectural Motivation", 1)
    doc.add_paragraph(
        "Traditional distributed systems built with Java RMI (Remote Method Invocation) and relational databases suffer from tight coupling, platform lock-in, synchronous blocking I/O, and lack of horizontal scalability. "
        "The modernized Distributed Auction Platform replaces the legacy Java RMI & MySQL setup with a high-throughput, horizontally partitioned microservice architecture."
    )
    doc.add_paragraph(
        "The new system introduces language-agnostic binary RPCs via Google Protocol Buffers (gRPC), asynchronous ASGI REST and WebSocket gateways via FastAPI, schema-flexible high-concurrency NoSQL storage via MongoDB, and real-time big data batch processing via Apache Spark (PySpark)."
    )

    # Architecture Comparison Table
    table = doc.add_table(rows=7, cols=4)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    headers = ["Layer / Responsibility", "Legacy System (Java)", "Modern System (Current)", "Architectural Advantage"]
    for i, h in enumerate(headers):
        cell = table.cell(0, i)
        set_cell_background(cell, "312E81")
        set_cell_margins(cell, 120, 120, 120, 120)
        p = cell.paragraphs[0]
        r = p.add_run(h)
        r.font.bold = True
        r.font.color.rgb = RGBColor(255, 255, 255)
        r.font.size = Pt(9.5)

    data = [
        ("Frontend UI", "Static Java HTML Resource", "React 18 (Vite + TypeScript)", "Reactive component state, live timers, WebSocket streams."),
        ("Web Gateway", "Java Sun HTTP Server", "FastAPI (Python ASGI)", "Asynchronous event loop, native WebSockets, OpenAPI docs."),
        ("Distributed RPC", "Java RMI (Port 1099)", "gRPC (HTTP/2 + Protobuf)", "Sub-millisecond binary serialization, cross-language stubs."),
        ("Database", "MySQL (Relational Tables)", "MongoDB 7.0 (NoSQL)", "Atomic findOneAndUpdate without row/table locks."),
        ("Analytics Engine", "Hadoop MapReduce / Scripts", "Apache Spark (PySpark)", "In-memory DataFrame operations, ALS collaborative filtering."),
        ("Orchestration", "Docker Compose", "Multi-stage Docker Compose", "Isolated microservice network, scalable replicas.")
    ]

    for row_idx, row_data in enumerate(data, start=1):
        for col_idx, text in enumerate(row_data):
            cell = table.cell(row_idx, col_idx)
            set_cell_background(cell, "F8FAFC" if row_idx % 2 == 0 else "FFFFFF")
            set_cell_margins(cell, 80, 80, 100, 100)
            p = cell.paragraphs[0]
            r = p.add_run(text)
            r.font.size = Pt(8.5)
            r.font.color.rgb = RGBColor(51, 65, 85)

    doc.add_paragraph()

    # 2. Distributed Communication & gRPC Sharding
    add_styled_heading(doc, "2. Distributed Communication & gRPC Shard Partitioning", 1)
    doc.add_paragraph(
        "Inter-service communication between the API Gateway and the worker shards is executed using Google Protocol Buffers (gRPC) running over HTTP/2. "
        "The contract is strictly defined in 'proto/auction.proto'."
    )
    
    add_styled_heading(doc, "Protocol Buffer Service Contract (auction.proto)", 2)
    proto_snippet = """syntax = "proto3";
package auction;

service AuctionShardService {
    rpc CreateAuction (CreateAuctionRequest) returns (Auction);
    rpc GetAuction (GetAuctionRequest) returns (Auction);
    rpc PlaceBid (PlaceBidRequest) returns (BidResponse);
    rpc ListBids (ListBidsRequest) returns (BidListResponse);
    rpc ListAuctions (ListAuctionsRequest) returns (AuctionListResponse);
}"""
    add_code_block(doc, proto_snippet)

    doc.add_paragraph(
        "Shard Partitioning Strategy:\n"
        "1. Horizontal Partitioning: Active auctions are distributed across multiple independent worker nodes (Shard 1 on port 50051, Shard 2 on port 50052).\n"
        "2. Consistent Hashing Router: The Gateway hashes the unique Auction ID (MD5/Modulo) to deterministically map incoming requests to the appropriate shard stub.\n"
        "3. High Availability Fallback: If a target shard is not explicitly specified, the Gateway queries primary and secondary stubs with sub-millisecond failover."
    )

    # 3. Database Design & Concurrency
    add_styled_heading(doc, "3. Database Design & Atomic Concurrency Guarantees", 1)
    doc.add_paragraph(
        "In a distributed auction exchange, the most critical challenge is race conditions: multiple bidders placing simultaneous bids at the exact same millisecond. "
        "In relational databases, this often leads to deadlocks or lock contention under heavy load."
    )
    doc.add_paragraph(
        "To solve this, the shard service utilizes MongoDB's atomic find_one_and_update command with conditional filter expressions:"
    )

    concurrency_code = """updated_doc = self.auctions.find_one_and_update(
    {
        "_id": ObjectId(auction_id),
        "status": "ACTIVE",
        "end_time": {"$gt": now},
        "current_price": {"$lt": amount}  # Conditional check: only update if bid exceeds current
    },
    {
        "$set": {"current_price": amount, "highest_bidder": bidder},
        "$inc": {"total_bids": 1}
    },
    return_document=ReturnDocument.AFTER
)"""
    add_code_block(doc, concurrency_code)

    doc.add_paragraph(
        "Mathematical Guarantee: If 50 concurrent bids are received at the same microsecond, MongoDB's document-level atomic lock executes exactly one update per price increment. "
        "Any bid with an amount lower than or equal to the winner of the microsecond race will fail the conditional filter and be rejected immediately without data corruption."
    )

    # 4. PySpark Big Data Analytics
    add_styled_heading(doc, "4. PySpark Distributed Analytics Engine", 1)
    doc.add_paragraph(
        "Every lifecycle event (AUCTION_CREATED, BID_PLACED, AUCTION_ENDED) is appended to the 'events' collection in MongoDB. "
        "The PySpark analytics engine continuously processes this event stream to compute high-value intelligence:"
    )

    doc.add_paragraph(
        "A. Trending Auctions Algorithm:\n"
        "Calculates auction popularity velocity based on weighted metrics:\n"
        "Trending Score = (Total Bids × 2.0) + (Recent Bids [1h] × 5.0) + (Unique Bidders × 4.0) + (Price Growth % × 0.5)\n\n"
        "B. Personalized User Recommendations (Collaborative Filtering):\n"
        "Extracts category affinities and bidding history for each user, identifying other active auctions in preferred categories with similarity match scores up to 95%.\n\n"
        "C. Shill Bidding & Anomaly Detection:\n"
        "1. High-Frequency Bidding: Flags accounts submitting consecutive bids under 2.5 seconds apart.\n"
        "2. Extreme Price Surge: Flags sudden single-bid increases greater than 200% over the previous bid."
    )

    # 5. React Frontend & Live WebSockets
    add_styled_heading(doc, "5. Real-Time Web Layer & React 18 Architecture", 1)
    doc.add_paragraph(
        "The frontend is built with React 18, Vite, TypeScript, and TailwindCSS, featuring a modern luxury dark-mode aesthetic. "
        "Key capabilities include:\n"
        "• Live Countdown Timers: Real-time visual countdown with pulsing warning states under 30 seconds.\n"
        "• Interactive Live Bidding Room: Dedicated modal connecting to WebSocket '/ws/auctions/{id}' with live activity feed animations on incoming bids.\n"
        "• PySpark Dashboard: Interactive leaderboard visualizer displaying live trending rankings, personalized recommendation carousels, and fraud alerts."
    )

    doc.save("SYSTEM_EXPLANATION.docx")
    doc.save("SYSTEM_EXPLANATION.doc")
    print("[OK] Generated SYSTEM_EXPLANATION.docx and SYSTEM_EXPLANATION.doc")

def generate_step_by_step_guide():
    doc = Document()
    
    # Page setup
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    # Document Title
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(10)
    title_p.paragraph_format.space_after = Pt(2)
    t_run = title_p.add_run("Step-by-Step System Execution Guide")
    t_run.font.size = Pt(24)
    t_run.font.bold = True
    t_run.font.color.rgb = RGBColor(30, 27, 75)

    sub_p = doc.add_paragraph()
    sub_p.paragraph_format.space_after = Pt(18)
    s_run = sub_p.add_run("NovaAuction Distributed System • Complete Setup, Running, and Testing Manual")
    s_run.font.size = Pt(13)
    s_run.font.color.rgb = RGBColor(100, 116, 139)

    add_callout(doc, "This guide walks you through every step required to run, test, and demonstrate the Distributed Auction System on Windows or Docker.", "USER MANUAL:")

    # 1. Prerequisites
    add_styled_heading(doc, "1. Prerequisites & Environment Setup", 1)
    doc.add_paragraph(
        "Ensure the following software packages are installed on your machine:\n"
        "1. Python 3.10+ (with pip)\n"
        "2. Node.js 18+ (with npm)\n"
        "3. MongoDB (MongoDB Community Server running on port 27017 or Docker)\n"
        "4. Docker Desktop (Optional, for containerized execution)"
    )

    # 2. Method 1: 1-Click Launch
    add_styled_heading(doc, "2. Method 1: 1-Click Launch (Recommended for Windows)", 1)
    doc.add_paragraph(
        "The easiest way to start the entire distributed system on Windows is using the automated batch launcher:"
    )
    doc.add_paragraph("Step 1: Open PowerShell or Command Prompt in the project root directory:")
    add_code_block(doc, "cd \"c:\\School Projects\\Sem-8\\Distributed_Programming\\rmi-distributed-auction\"\n.\\start_all.bat")
    doc.add_paragraph(
        "Step 2: Alternatively, simply double-click 'start_all.bat' in Windows File Explorer.\n\n"
        "What happens automatically:\n"
        "• Seeds MongoDB with 5 luxury auctions and bid logs.\n"
        "• Opens Terminal 1: Auction Shard 1 (gRPC on port 50051).\n"
        "• Opens Terminal 2: Auction Shard 2 (gRPC on port 50052).\n"
        "• Opens Terminal 3: FastAPI Gateway (REST + WebSockets on port 8000).\n"
        "• Opens Terminal 4: PySpark Analytics Daemon (runs every 30s).\n"
        "• Opens Terminal 5: React Web UI (Vite dev server on port 3000)."
    )

    # 3. Method 2: Manual Terminal-by-Terminal Launch
    add_styled_heading(doc, "3. Method 2: Manual Terminal-by-Terminal Launch", 1)
    doc.add_paragraph("If you want to start each service individually in separate PowerShell windows:")

    doc.add_paragraph("Terminal 1: Start Auction Shard 1 (gRPC Worker 1)")
    add_code_block(doc, "cd backend\\shard\n$env:SHARD_ID=\"1\"; $env:PORT=\"50051\"; $env:MONGO_URI=\"mongodb://localhost:27017\"; python server.py")

    doc.add_paragraph("Terminal 2: Start Auction Shard 2 (gRPC Worker 2)")
    add_code_block(doc, "cd backend\\shard\n$env:SHARD_ID=\"2\"; $env:PORT=\"50052\"; $env:MONGO_URI=\"mongodb://localhost:27017\"; python server.py")

    doc.add_paragraph("Terminal 3: Start FastAPI Gateway Server")
    add_code_block(doc, "cd backend\\gateway\n$env:SHARD_HOSTS=\"localhost:50051,localhost:50052\"; $env:MONGO_URI=\"mongodb://localhost:27017\"; $env:PORT=\"8000\"; python main.py")

    doc.add_paragraph("Terminal 4: Start PySpark Analytics Pipeline")
    add_code_block(doc, "cd analytics\n$env:MONGO_URI=\"mongodb://localhost:27017\"; python run_all.py")

    doc.add_paragraph("Terminal 5: Start React Frontend")
    add_code_block(doc, "cd frontend\nnpm install\nnpm run dev")

    # 4. Method 3: Docker Compose
    add_styled_heading(doc, "4. Method 3: Running via Docker Compose", 1)
    doc.add_paragraph("To run the full cluster in isolated Docker containers:")
    add_code_block(doc, "docker compose up -d --build")
    doc.add_paragraph("To stop the Docker cluster:\n")
    add_code_block(doc, "docker compose down")

    # 5. Exploring & Verifying
    add_styled_heading(doc, "5. Accessing & Verifying the System", 1)
    
    table2 = doc.add_table(rows=5, cols=3)
    table2.alignment = WD_TABLE_ALIGNMENT.CENTER
    h2 = ["Service", "URL / Connection", "Purpose"]
    for i, h in enumerate(h2):
        cell = table2.cell(0, i)
        set_cell_background(cell, "312E81")
        set_cell_margins(cell, 120, 120, 120, 120)
        p = cell.paragraphs[0]
        r = p.add_run(h)
        r.font.bold = True
        r.font.color.rgb = RGBColor(255, 255, 255)
        r.font.size = Pt(9.5)

    data2 = [
        ("React Web UI", "http://localhost:3000", "Main user interface, live bidding rooms, analytics dashboard."),
        ("FastAPI API Docs", "http://localhost:8000/docs", "Interactive Swagger UI for all REST endpoints & schemas."),
        ("FastAPI Health", "http://localhost:8000/api/health", "Healthcheck endpoint returning cluster status."),
        ("MongoDB Compass", "mongodb://localhost:27017", "Inspect collections: auctions, bids, events, analytics_*.")
    ]

    for row_idx, row_data in enumerate(data2, start=1):
        for col_idx, text in enumerate(row_data):
            cell = table2.cell(row_idx, col_idx)
            set_cell_background(cell, "F8FAFC" if row_idx % 2 == 0 else "FFFFFF")
            set_cell_margins(cell, 80, 80, 100, 100)
            p = cell.paragraphs[0]
            r = p.add_run(text)
            r.font.size = Pt(8.5)

    doc.add_paragraph()

    # 6. Interactive Testing Walkthrough
    add_styled_heading(doc, "6. Interactive Demo & Real-Time Verification Flow", 1)
    doc.add_paragraph(
        "Follow these steps to demonstrate the distributed and real-time capabilities to an examiner or user:\n\n"
        "Step 1: Open two separate browser windows side-by-side at http://localhost:3000.\n"
        "Step 2: In Window 1, select user '@alice_collector' from the top right navbar.\n"
        "Step 3: In Window 2, select user '@bob_trader'.\n"
        "Step 4: Both windows click on the 'Rolex Daytona' auction card to enter the Live Bidding Room.\n"
        "Step 5: In Window 1, place a bid of +$50. Observe that Window 2 instantly receives the update via WebSockets with zero page reload!\n"
        "Step 6: Navigate to the 'PySpark Analytics' tab and click 'Run Spark Analytics Now' to see trending scores and user recommendation updates in real time."
    )

    # 7. Automated Concurrency Testing
    add_styled_heading(doc, "7. Automated Concurrency & Stress Testing", 1)
    doc.add_paragraph(
        "To verify race-condition protection and atomic conditional updates under concurrent load, run the automated test suite:"
    )
    add_code_block(doc, "python backend\\test_system.py")
    doc.add_paragraph(
        "The script simulates multiple simultaneous threads firing conflicting bids at the same millisecond and verifies that only the valid highest bid is accepted by MongoDB."
    )

    # 8. Stopping the System
    add_styled_heading(doc, "8. Stopping the Services", 1)
    doc.add_paragraph(
        "To stop all background processes, run:\n"
    )
    add_code_block(doc, ".\\stop_all.bat")
    doc.add_paragraph("Or close the open Command Prompt / PowerShell windows.")

    doc.save("STEP_BY_STEP_RUN_GUIDE.docx")
    doc.save("STEP_BY_STEP_RUN_GUIDE.doc")
    print("[OK] Generated STEP_BY_STEP_RUN_GUIDE.docx and STEP_BY_STEP_RUN_GUIDE.doc")

if __name__ == "__main__":
    generate_system_explanation()
    generate_step_by_step_guide()
