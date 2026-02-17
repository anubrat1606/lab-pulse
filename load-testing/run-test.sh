#!/bin/bash

# Lab-Pulse Load Testing Runner
# Quick script to run load tests with different configurations

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║         Lab-Pulse Load Testing Suite                      ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Installing dependencies...${NC}"
    npm install
    echo ""
fi

# Menu
echo -e "${GREEN}Select a test to run:${NC}"
echo ""
echo "  1) Light Test (50 students) - Safe for production"
echo "  2) Medium Test (75 students) - Approaching limits"
echo "  3) Heavy Test (93 students) - 3 concurrent labs"
echo "  4) Extreme Test (95 students) - Near Firebase limit"
echo "  5) Artillery HTTP Test - Web performance"
echo "  6) Custom Test - Specify student count"
echo "  0) Exit"
echo ""
read -p "Enter your choice [0-6]: " choice

case $choice in
    1)
        echo -e "\n${GREEN}🚀 Running Light Test (50 students)...${NC}\n"
        node firebase-load-test.js
        ;;
    2)
        echo -e "\n${YELLOW}⚠️  Running Medium Test (75 students)...${NC}\n"
        echo -e "${YELLOW}This will use 75% of your Firebase connection limit.${NC}\n"
        read -p "Continue? (y/n): " confirm
        if [ "$confirm" = "y" ]; then
            TEST_STUDENTS=75 node firebase-load-test.js
        fi
        ;;
    3)
        echo -e "\n${YELLOW}⚠️  Running Heavy Test (93 students - 3 labs)...${NC}\n"
        echo -e "${YELLOW}This will use 93% of your Firebase connection limit.${NC}\n"
        read -p "Continue? (y/n): " confirm
        if [ "$confirm" = "y" ]; then
            TEST_STUDENTS=93 node firebase-load-test.js
        fi
        ;;
    4)
        echo -e "\n${RED}⚠️  WARNING: Extreme Test (95 students)${NC}\n"
        echo -e "${RED}This will use 95% of your Firebase connection limit!${NC}"
        echo -e "${RED}Real users may not be able to connect during this test.${NC}\n"
        read -p "Are you sure? (yes/no): " confirm
        if [ "$confirm" = "yes" ]; then
            TEST_STUDENTS=95 node firebase-load-test.js
        else
            echo -e "${GREEN}Test cancelled.${NC}"
        fi
        ;;
    5)
        echo -e "\n${GREEN}🚀 Running Artillery HTTP Test...${NC}\n"
        if command -v artillery &> /dev/null; then
            artillery run --output report.json artillery-config.yml
            echo -e "\n${GREEN}Generating HTML report...${NC}"
            artillery report report.json
            echo -e "\n${GREEN}✓ Report saved to: report.html${NC}"
        else
            echo -e "${RED}Artillery not installed. Install with: npm install -g artillery${NC}"
        fi
        ;;
    6)
        echo ""
        read -p "Enter number of students to simulate: " num_students
        if [ "$num_students" -gt 95 ]; then
            echo -e "${RED}⚠️  WARNING: Testing with more than 95 students will exceed Firebase limits!${NC}"
            read -p "Continue anyway? (yes/no): " confirm
            if [ "$confirm" != "yes" ]; then
                echo -e "${GREEN}Test cancelled.${NC}"
                exit 0
            fi
        fi
        echo -e "\n${GREEN}🚀 Running Custom Test ($num_students students)...${NC}\n"
        TEST_STUDENTS=$num_students node firebase-load-test.js
        ;;
    0)
        echo -e "${GREEN}Goodbye!${NC}"
        exit 0
        ;;
    *)
        echo -e "${RED}Invalid choice. Exiting.${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}✓ Test completed!${NC}"
echo ""
